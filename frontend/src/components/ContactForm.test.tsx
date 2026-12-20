import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "./ContactForm";
import { sendContact } from "@/lib/api";

vi.mock("@/lib/api", () => ({ sendContact: vi.fn() }));
const mockSend = vi.mocked(sendContact);

function fill() {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello there" } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: /send message/i }));
}

describe("ContactForm", () => {
  beforeEach(() => {
    mockSend.mockReset();
  });

  it("shows confirmation and clears the form on success", async () => {
    mockSend.mockResolvedValue({ status: "sent" });
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByRole("status")).toHaveTextContent(/has been sent/i);
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.getByLabelText("Message")).toHaveValue("");
  });

  it("places server field errors beside their fields", async () => {
    mockSend.mockResolvedValue({
      status: "validation_error",
      errors: { email: "Email is malformed", name: "Name required" },
    });
    render(<ContactForm />);
    fill();
    submit();
    const email = await screen.findByLabelText("Email");
    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAccessibleDescription("Email is malformed");
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("Name required");
    expect(screen.getByLabelText("Message")).not.toHaveAttribute("aria-invalid");
  });

  it("blocks obviously invalid input without calling the API", () => {
    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "nope" } });
    submit();
    expect(mockSend).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(/enter your name/i);
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(/valid email/i);
    expect(screen.getByLabelText("Message")).toHaveAccessibleDescription(/enter a message/i);
  });

  it("keeps values and shows a retry time on 429", async () => {
    mockSend.mockResolvedValue({ status: "rate_limited", retryAfterSeconds: 300 });
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(/5 minutes/);
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Message")).toHaveValue("Hello there");
  });

  it("keeps values and shows an error on 502", async () => {
    mockSend.mockResolvedValue({ status: "delivery_failed" });
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be delivered/i);
    expect(screen.getByLabelText("Email")).toHaveValue("ada@example.com");
  });

  it("keeps values and shows a generic error on unknown failure", async () => {
    mockSend.mockResolvedValue({ status: "error" });
    render(<ContactForm />);
    fill();
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
  });

  it("limits the message to 5000 characters and shows a live count", () => {
    render(<ContactForm />);
    const message = screen.getByLabelText("Message");
    expect(message).toHaveAttribute("maxlength", "5000");
    fireEvent.change(message, { target: { value: "abc" } });
    expect(screen.getByText("3 / 5000")).toBeInTheDocument();
  });

  it("disables the submit button while sending", async () => {
    let resolve: (v: { status: "sent" }) => void = () => {};
    mockSend.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<ContactForm />);
    fill();
    submit();
    expect(screen.getByRole("button", { name: /sending/i })).toBeDisabled();
    resolve({ status: "sent" });
    await screen.findByRole("status");
  });
});
