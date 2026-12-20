"""Contact form route (Req 8)."""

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


@router.post("", status_code=202)
async def submit_contact(request: Request, mailer: MailerDep, limiter: LimiterDep) -> JSONResponse:
    address = request.client.host if request.client else "unknown"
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
