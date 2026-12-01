import { describe, expect, it } from "vitest";
import { enquiryInputSchema } from "@/lib/enquiry-validation";

const validEnquiry = {
  fullName: "Amina K.",
  contact: "+254 700 123 456",
  category: "Community idea" as const,
  message: "I would like to share a community idea.",
  consent: true as const,
  companyWebsite: "",
  formStartedAt: 1_798_790_400_000,
};

describe("public enquiry validation", () => {
  it("requires consent before storing a message", () => {
    expect(enquiryInputSchema.safeParse({ ...validEnquiry, consent: false }).success).toBe(false);
  });

  it("rejects national ID or voter-number fields", () => {
    expect(
      enquiryInputSchema.safeParse({ ...validEnquiry, nationalId: "12345678" }).success,
    ).toBe(false);
  });

  it("accepts a valid phone contact and an optional ward", () => {
    expect(
      enquiryInputSchema.safeParse({ ...validEnquiry, wardId: "00000000-0000-4000-8000-000000000001" })
        .success,
    ).toBe(true);
  });
});