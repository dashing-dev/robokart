import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";

const submitInquiry = vi.fn();
vi.mock("@/lib/api/repositories/inquiries", () => ({
  submitInquiry: (...args: unknown[]) => submitInquiry(...args),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { InquiryForm } from "@/components/forms/InquiryForm";

function fillValid() {
  fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: "Asha Rai" } });
  fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: "asha@example.com" } });
  fireEvent.change(screen.getByLabelText(/your message/i), { target: { value: "Hello there" } });
  fireEvent.click(screen.getByLabelText(/i agree that robokart/i));
}

describe("InquiryForm", () => {
  afterEach(() => {
  cleanup();
  });
  beforeEach(() => submitInquiry.mockReset());

  it("shows an error summary and sends nothing when required fields are empty", async () => {
    render(<InquiryForm source="/contact" />);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/please fix the following/i);
    expect(submitInquiry).not.toHaveBeenCalled();
  });

  it("submits a valid enquiry and shows a confirmation", async () => {
    submitInquiry.mockResolvedValue({ ok: true, data: {} });
    render(<InquiryForm source="/contact" />);
    fillValid();
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/your enquiry has been sent/i);
    expect(submitInquiry).toHaveBeenCalledTimes(1);
    expect(submitInquiry.mock.calls[0]?.[0]).toMatchObject({
      inquiry_type: "general",
      name: "Asha Rai",
      email: "asha@example.com",
      consent: true,
      source: "/contact",
    });
  });

  it("maps server validation errors back onto the form and keeps the answers", async () => {
    submitInquiry.mockResolvedValue({
      ok: false,
      error: new ApiError({
        status: 400,
        code: "validation_error",
        detail: "Please correct the highlighted fields.",
        fieldErrors: { email: ["That address is not accepted."] },
      }),
    });
    render(<InquiryForm source="/contact" />);
    fillValid();
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    // Shown both in the error summary and next to the field itself.
    const messages = await screen.findAllByText(/that address is not accepted/i, {
      selector: "li, p",
    });
    expect(messages.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByLabelText(/^email/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/your name/i)).toHaveValue("Asha Rai");
  });

  it("does not claim success when the request fails, and keeps the answers", async () => {
    submitInquiry.mockResolvedValue({
      ok: false,
      error: new ApiError({ status: 0, code: "network_error", detail: "offline" }),
    });
    render(<InquiryForm source="/contact" />);
    fillValid();
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/your enquiry was not sent/i);
    expect(screen.queryByText(/has been sent/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/your name/i)).toHaveValue("Asha Rai");
  });

  it("ignores submissions that fill the honeypot", async () => {
    render(<InquiryForm source="/contact" />);
    fillValid();
    fireEvent.change(document.querySelector('input[name="company_website"]') as HTMLInputElement, {
      target: { value: "spam" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
    expect(submitInquiry).not.toHaveBeenCalled();
  });

  it("lets visitors change the enquiry type when allowed", () => {
    render(<InquiryForm source="/contact" allowTypeChange />);
    fireEvent.change(screen.getByLabelText(/what is your enquiry about/i), {
      target: { value: "project_development" },
    });
    expect(screen.getByLabelText(/project context/i)).toBeInTheDocument();
  });

  it("restricts the type selector to the allowed types", () => {
    render(
      <InquiryForm
        source="/engineering/services"
        allowTypeChange
        initialType="project_development"
        types={["project_development", "hardware_software_solution", "general"]}
      />,
    );
    const select = screen.getByLabelText(/what is your enquiry about/i) as HTMLSelectElement;
    const values = Array.from(select.options).map((o) => o.value);
    expect(values).toEqual(["project_development", "hardware_software_solution", "general"]);
  });
});
