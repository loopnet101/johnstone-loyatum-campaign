import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useServerFn } from "@tanstack/react-router";
import { ArrowUpRight, Send, Share2, ShieldCheck, Vote } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { listPublicWards } from "@/lib/public-content.functions";
import { enquiryCategories, enquiryInputSchema } from "@/lib/enquiry-validation";
import { submitEnquiry } from "@/lib/enquiries.functions";

const wardsQueryOptions = queryOptions({
  queryKey: ["public-wards"],
  queryFn: async () => {
    try {
      return await listPublicWards();
    } catch {
      return [];
    }
  },
});

export const Route = createFileRoute("/join")({
  loader: ({ context }) => context.queryClient.ensureQueryData(wardsQueryOptions),
  head: () => ({
    meta: [
      { title: "Join the Campaign — Johnstone Loyatum" },
      { name: "description", content: "Send a private message to the Johnstone Loyatum campaign in Pokot South." },
      { property: "og:title", content: "Join the Campaign — Johnstone Loyatum" },
      { property: "og:description", content: "Share an idea, ask a campaign question, or offer to volunteer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { data: wards } = useSuspenseQuery(wardsQueryOptions);
  const sendEnquiry = useServerFn(submitEnquiry);
  const formStartedAt = useRef(Date.now());
  const [category, setCategory] = useState<(typeof enquiryCategories)[number]>("Campaign question");
  const [wardId, setWardId] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);

  const shareCampaign = () => {
    const message = "Pokot South 2027 — Johnstone Loyatum TOSHA! Tuko pamoja!";
    window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${window.location.origin}`)}`, "_blank", "noopener,noreferrer");
  };

  const submitMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFeedback(null);
    const values = new FormData(form);
    const parsed = enquiryInputSchema.safeParse({
      fullName: values.get("fullName"),
      contact: values.get("contact"),
      ...(wardId ? { wardId } : {}),
      category,
      message: values.get("message"),
      consent,
      companyWebsite: values.get("companyWebsite") ?? "",
      formStartedAt: formStartedAt.current,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFeedback({ kind: "error", message: firstIssue?.message ?? "Please check the form and try again." });
      return;
    }

    setSubmitting(true);
    try {
      const result = await sendEnquiry({ data: parsed.data });
      if (!result.ok) {
        setFeedback({ kind: "error", message: result.error });
        return;
      }
      form.reset();
      setCategory("Campaign question");
      setWardId("");
      setConsent(false);
      formStartedAt.current = Date.now();
      setFeedback({ kind: "success", message: "Message received. It has been sent privately to the campaign team." });
    } catch {
      setFeedback({ kind: "error", message: "We couldn't send your message. Please try again later." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-background text-foreground">
      <section className="flex min-h-[calc(100svh-4rem)] flex-col bg-ink text-ink-foreground">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-12 md:py-20">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-sun">Pokot South 2027</p>
          <h1 className="mt-4 font-display text-6xl sm:text-8xl">Tuko pamoja.</h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-ink-foreground/80">
            Share an idea, ask the campaign team a question, or offer to help.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Button onClick={shareCampaign} className="h-auto bg-sun px-6 py-4 text-base font-bold uppercase text-ink hover:bg-sun/90">
              <Share2 aria-hidden="true" /> Share on WhatsApp
            </Button>
            <Button asChild variant="outline" className="h-auto border-ink-foreground/50 bg-transparent px-6 py-4 text-base font-bold text-ink-foreground hover:bg-ink-foreground hover:text-ink">
              <a href="https://www.iebc.or.ke" target="_blank" rel="noreferrer">
                <Vote aria-hidden="true" /> Voter registration <ArrowUpRight aria-hidden="true" />
              </a>
            </Button>
          </div>
          <Link to="/track" className="mt-10 inline-flex items-center gap-2 self-start text-sm font-bold text-sun underline underline-offset-4">
            See the public record <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="enquiry-title" className="border-t border-border">
        <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
          <p className="inline-flex items-center gap-2 text-sm font-bold uppercase text-highland">
            <ShieldCheck aria-hidden="true" className="size-4" /> Private message
          </p>
          <h2 id="enquiry-title" className="mt-3 font-display text-4xl sm:text-5xl">Talk to the campaign.</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
            Your message and contact details are stored privately for the campaign team. We do not ask for national ID or voter numbers.
          </p>

          <form className="mt-8 space-y-6" onSubmit={submitMessage}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fullName">Your name</Label>
                <Input id="fullName" name="fullName" autoComplete="name" minLength={2} maxLength={100} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact">Phone or email</Label>
                <Input id="contact" name="contact" autoComplete="on" inputMode="text" placeholder="+254 … or name@example.com" minLength={7} maxLength={160} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ward">Ward <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <select
                  id="ward"
                  name="ward"
                  value={wardId}
                  onChange={(event) => setWardId(event.currentTarget.value)}
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Choose a ward</option>
                  {wards.map((ward) => <option key={ward.id} value={ward.id}>{ward.name}</option>)}
                </select>
                {wards.length === 0 ? <p className="text-xs text-muted-foreground">Ward choices are unavailable; you can still send without one.</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">What is this about?</Label>
                <select
                  id="category"
                  name="category"
                  value={category}
                  onChange={(event) => setCategory(event.currentTarget.value as (typeof enquiryCategories)[number])}
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {enquiryCategories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Your message</Label>
              <Textarea id="message" name="message" rows={5} minLength={5} maxLength={1200} required placeholder="Write your message here" />
              <p className="text-xs text-muted-foreground">Up to 1,200 characters.</p>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox id="consent" checked={consent} onCheckedChange={(checked) => setConsent(checked === true)} aria-invalid={feedback?.kind === "error" && !consent} />
              <Label htmlFor="consent" className="cursor-pointer text-sm leading-relaxed">
                I agree the campaign team may use my contact details to respond to this message.
              </Label>
            </div>

            <div aria-hidden="true" className="sr-only">
              <label htmlFor="companyWebsite">Leave this field blank</label>
              <Input id="companyWebsite" name="companyWebsite" tabIndex={-1} autoComplete="off" />
            </div>

            {feedback ? (
              <p role={feedback.kind === "error" ? "alert" : "status"} className={feedback.kind === "error" ? "text-sm font-semibold text-destructive" : "text-sm font-semibold text-highland"}>
                {feedback.message}
              </p>
            ) : null}

            <Button type="submit" disabled={submitting} className="h-auto min-h-11 px-6 py-3 text-base font-bold">
              <Send aria-hidden="true" /> {submitting ? "Sending…" : "Send message"}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}