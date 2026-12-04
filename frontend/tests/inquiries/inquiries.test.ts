import { describe, expect, it } from "vitest";
import { inquiryConfigs, inquiryTypeOrder, resolveInquiryType } from "@/lib/inquiries/config";
import { buildInquiryRequest, emptyValues, validateInquiry } from "@/lib/inquiries/validate";

const valid = () => ({
  ...emptyValues(),
  name: "Asha Rai",
  email: "asha@example.com",
  message: "Hello",
  consent: true,
});

describe("resolveInquiryType", () => {
  it("accepts canonical names and short aliases", () => {
    expect(resolveInquiryType("course_interest")).toBe("course_interest");
    expect(resolveInquiryType("course")).toBe("course_interest");
    expect(resolveInquiryType("exhibition")).toBe("exhibition");
    expect(resolveInquiryType("project")).toBe("project_development");
    expect(resolveInquiryType("PARTNERSHIP")).toBe("institutional_partnership");
  });
  it("falls back to general for missing or unknown values", () => {
    expect(resolveInquiryType(undefined)).toBe("general");
    expect(resolveInquiryType("nonsense")).toBe("general");
    expect(resolveInquiryType(["course", "x"])).toBe("course_interest");
  });
  it("has a config for every selectable type", () => {
    for (const type of inquiryTypeOrder) expect(inquiryConfigs[type].type).toBe(type);
  });
});

describe("validateInquiry", () => {
  it("passes a complete general enquiry", () => {
    expect(validateInquiry(inquiryConfigs.general, valid())).toEqual({});
  });
  it("requires name, email, message and consent", () => {
    const errors = validateInquiry(inquiryConfigs.general, emptyValues());
    expect(Object.keys(errors).sort()).toEqual(["consent", "email", "message", "name"]);
  });
  it("rejects a malformed email", () => {
    const errors = validateInquiry(inquiryConfigs.general, { ...valid(), email: "nope" });
    expect(errors.email).toBeDefined();
  });
  it("treats phone as optional but validates it when present", () => {
    expect(validateInquiry(inquiryConfigs.general, valid()).phone).toBeUndefined();
    expect(
      validateInquiry(inquiryConfigs.general, { ...valid(), phone: "abc" }).phone,
    ).toBeDefined();
    expect(
      validateInquiry(inquiryConfigs.general, { ...valid(), phone: "9843405616" }).phone,
    ).toBeUndefined();
  });
  it("requires an organisation for partnership and exhibition enquiries", () => {
    expect(
      validateInquiry(inquiryConfigs.institutional_partnership, valid()).organization,
    ).toBeDefined();
    expect(validateInquiry(inquiryConfigs.exhibition, valid()).organization).toBeDefined();
    expect(
      validateInquiry(inquiryConfigs.exhibition, { ...valid(), organization: "Example School" })
        .organization,
    ).toBeUndefined();
  });
  it("requires project context, outcome and timeline for project enquiries", () => {
    const errors = validateInquiry(inquiryConfigs.project_development, { ...valid(), message: "" });
    expect(Object.keys(errors).sort()).toEqual([
      "details.desired_outcome",
      "details.project_context",
      "details.timeline",
    ]);
    expect(errors.message).toBeUndefined(); // message is optional for project work
  });
  it("trims whitespace-only values as empty", () => {
    expect(validateInquiry(inquiryConfigs.general, { ...valid(), name: "   " }).name).toBeDefined();
  });
});

describe("buildInquiryRequest", () => {
  it("sends only what was provided, trimmed, with type and source", () => {
    const req = buildInquiryRequest(
      inquiryConfigs.course_interest,
      { ...valid(), name: "  Asha Rai ", details: { interest: " robotics ", learner_level: "" } },
      { source: "/contact" },
    );
    expect(req).toEqual({
      inquiry_type: "course_interest",
      name: "Asha Rai",
      email: "asha@example.com",
      message: "Hello",
      consent: true,
      details: { interest: "robotics" },
      source: "/contact",
    });
  });
  it("omits organisation for types that hide it", () => {
    const req = buildInquiryRequest(inquiryConfigs.general, { ...valid(), organization: "Sneaky" });
    expect(req.organization).toBeUndefined();
  });
  it("merges page context (e.g. the program) into details", () => {
    const req = buildInquiryRequest(inquiryConfigs.course_interest, valid(), {
      context: { program: "Robotics", program_slug: "robotics" },
    });
    expect(req.details).toEqual({ program: "Robotics", program_slug: "robotics" });
  });
  it("never includes prices, totals or unrelated fields", () => {
    const req = buildInquiryRequest(inquiryConfigs.general, valid());
    expect(Object.keys(req).sort()).toEqual([
      "consent",
      "email",
      "inquiry_type",
      "message",
      "name",
    ]);
  });
});
