"""Contact form route (Req 8)."""

import os
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from app.contact_validator import validate_contact
from app.mailer import DeliveryError, Mailer
from app.models import ContactMessage
from app.rate_limiter import RateLimiter

router = APIRouter(prefix="/api/contact", tags=["contact"])


def get_mailer(request: Request) -> Mailer:
    mailer: Mailer = request.app.state.mailer
    return mailer


def get_rate_limiter(request: Request) -> RateLimiter:
    limiter: RateLimiter = request.app.state.rate_limiter
    return limiter


MailerDep = Annotated[Mailer, Depends(get_mailer)]
LimiterDep = Annotated[RateLimiter, Depends(get_rate_limiter)]


def client_address(request: Request) -> str:
    """Address used to rate limit a visitor.

    On Vercel the socket peer is the platform proxy, so every visitor would share one
    limit. Vercel overwrites ``X-Forwarded-For`` with the real client address, so it is
    trusted only when the ``VERCEL`` environment variable is set. Anywhere else the
    header is client-controlled and ignored.
    """
    if os.environ.get("VERCEL"):
        forwarded = request.headers.get("x-forwarded-for", "")
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return request.client.host if request.client else "unknown"


@router.post("", status_code=202)
async def submit_contact(request: Request, mailer: MailerDep, limiter: LimiterDep) -> JSONResponse:
    address = client_address(request)
    if not limiter.allow(address):
        return JSONResponse(
            {"detail": "Too many requests"},
            status_code=429,
            headers={"Retry-After": str(limiter.retry_after(address))},
        )

    body: Any
    try:
        body = await request.json()
    except ValueError:
        body = None
    if not isinstance(body, dict):
        return JSONResponse(
            {"errors": {"body": "Request body must be a JSON object."}}, status_code=422
        )

    errors = validate_contact(body.get("name"), body.get("email"), body.get("message"))
    if errors:
        return JSONResponse({"errors": errors}, status_code=422)

    message = ContactMessage(name=body["name"], email=body["email"], message=body["message"])
    try:
        await run_in_threadpool(mailer.send, message)
    except DeliveryError:
        return JSONResponse({"detail": "Delivery failed"}, status_code=502)
    return JSONResponse({"status": "sent"}, status_code=202)
