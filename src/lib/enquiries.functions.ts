import { createServerFn } from "@tanstack/react-start";
import { enquiryInputSchema } from "@/lib/enquiry-validation";

function normalizeContact(value: string) {
  const trimmed = value.trim().toLowerCase();
  return trimmed.includes("@") ? trimmed : trimmed.replace(/\D/g, "");
}

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => enquiryInputSchema.parse(input))
  .handler(async ({ data }) => {
    if (data.companyWebsite.trim()) return { ok: true as const };

    const elapsed = Date.now() - data.formStartedAt;
    if (elapsed < 1500 || elapsed > 6 * 60 * 60 * 1000) {
      return { ok: false as const, error: "Please refresh the form and try again." };
    }

    try {
      const { getRequest, getRequestHeader } = await import("@tanstack/react-start/server");
      const origin = getRequestHeader("origin");
      if (origin && new URL(origin).origin !== new URL(getRequest().url).origin) {
        return { ok: false as const, error: "We couldn't accept this submission." };
      }

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: recent, error: recentError } = await supabaseAdmin
        .from("enquiries")
        .select("contact")
        .gte("created_at", cutoff)
        .limit(250);

      if (recentError) throw recentError;
      const submittedContact = normalizeContact(data.contact);
      if ((recent ?? []).some((item) => normalizeContact(item.contact) === submittedContact)) {
        return {
          ok: false as const,
          error: "A message from this contact was received recently. Please try again later.",
        };
      }

      if (data.wardId) {
        const { data: ward, error: wardError } = await supabaseAdmin
          .from("wards")
          .select("id")
          .eq("id", data.wardId)
          .maybeSingle();
        if (wardError) throw wardError;
        if (!ward) return { ok: false as const, error: "Choose an available ward or leave it blank." };
      }

      const { error } = await supabaseAdmin.from("enquiries").insert({
        full_name: data.fullName,
        contact: data.contact,
        ward_id: data.wardId ?? null,
        category: data.category,
        message: data.message,
        consented_at: new Date().toISOString(),
      });
      if (error) throw error;

      return { ok: true as const };
    } catch {
      console.error("Public enquiry could not be stored.");
      return { ok: false as const, error: "We couldn't save your message. Please try again later." };
    }
  });