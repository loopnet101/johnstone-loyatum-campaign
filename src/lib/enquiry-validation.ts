import { z } from "zod";

export const enquiryCategories = [
  "Volunteer",
  "Community idea",
  "Campaign question",
  "Other",
] as const;

export const enquiryInputSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    contact: z
      .string()
      .trim()
      .min(7)
      .max(160)
      .refine(
        (value) =>
          z.string().email().safeParse(value).success ||
          /^\+?[0-9][0-9\s().-]{5,24}$/.test(value),
        "Enter a valid phone number or email address.",
      ),
    wardId: z.string().uuid().optional(),
    category: z.enum(enquiryCategories),
    message: z.string().trim().min(5).max(1200),
    consent: z.literal(true),
    companyWebsite: z.string().max(120),
    formStartedAt: z.number().int().positive(),
  })
  .strict();

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;