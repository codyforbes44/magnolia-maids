import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {ArrowRight,CheckCircle2,Phone} from "lucide-react";
import { submitCampaignLead } from "@/lib/campaign-leads.functions";
import { ContactPrefPicker } from "@/components/ContactPrefPicker";
import type { ContactPref } from "@/lib/contact-pref";
import { campaignLeadSchema } from "@/lib/campaign-lead-schema";
import type { CampaignContent } from "@/lib/campaigns";
import { PHONE_DISPLAY, PHONE_HREF } from "@/components/QuoteCallCTA";
import mascot from "@/assets/astro-mark.webp";
import { getAttribution } from "@/lib/attribution";
import { trackNextdoorEvent } from "@/components/NextdoorTracking";

const inputCls =
  "w-full rounded-2xl border border-border bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition";

function Field({ label, htmlFor, required, children }: { label: string; htmlFor: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="block text-sm font-semibold text-foreground mb-1.5">
        {label} {required ? <span className="text-accent-strong">*</span> : <span className="text-muted-foreground font-normal">(optional)</span>}
      </span>
      {children}
    </label>
  );
}

export function CampaignLeadForm({ campaign }: { campaign: CampaignContent }) {
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [contactPref, setContactPref] = useState<ContactPref>("email");
  const send = useServerFn(submitCampaignLead);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      campaign: campaign.key,
      name: String(fd.get("name") || ""),
      email: String(fd.get("email") || ""),
      phone: String(fd.get("phone") || ""),
      homeSize: String(fd.get("homeSize") || ""),
      preferredDate: String(fd.get("preferredDate") || ""),
      referralName: String(fd.get("referralName") || ""),
      referralEmail: String(fd.get("referralEmail") || ""),
      referralPhone: String(fd.get("referralPhone") || ""),
      referralConsent: fd.get("referralConsent") === "on",
      message: String(fd.get("message") || ""),
      contactPref,
    };

    const parsed = campaignLeadSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
      return;
    }

    setSending(true);
    try {
      await send({ data: { ...parsed.data, attribution: getAttribution() } });
      trackNextdoorEvent("LEAD");
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error(`Couldn't send that — please call or text ${PHONE_DISPLAY}.`);
    } finally {
      setSending(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-3xl bg-card border border-border shadow-brand p-8 md:p-10 text-center">
        <img loading="lazy" decoding="async" src={mascot} alt="" className="mx-auto w-20 animate-bob" />
        <h3 className="mt-4 font-display text-2xl md:text-3xl font-semibold text-foreground">We've got it. 🤍</h3>
        <p className="mt-3 text-muted-foreground max-w-md mx-auto">
          A confirmation with your details is on its way to your inbox, and a real person in Dallas will reply within one
          business hour.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Link
            to="/booking"
            className="tap-target inline-flex items-center gap-2 rounded-full bg-accent text-accent-foreground px-6 py-3 font-bold hover:brightness-105 transition"
          >
            Book a date now <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={PHONE_HREF}
            className="tap-target inline-flex items-center gap-2 rounded-full bg-card ring-1 ring-border px-6 py-3 font-bold text-foreground hover:bg-secondary transition"
          >
            <Phone className="h-4 w-4" /> {PHONE_DISPLAY}
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-3xl bg-card border border-border shadow-brand p-6 md:p-8">
      <h3 className="font-display text-2xl md:text-3xl font-semibold text-foreground">{campaign.formHeading}</h3>
      <p className="mt-2 text-muted-foreground">{campaign.formSub}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="cl-name" required>
          <input id="cl-name" name="name" required autoComplete="name" maxLength={120} placeholder="Sarah Whitfield" className={inputCls} />
        </Field>
        <Field label="Email" htmlFor="cl-email" required>
          <input id="cl-email" name="email" type="email" required autoComplete="email" maxLength={255} placeholder="you@email.com" className={inputCls} />
        </Field>
        <Field label="Phone" htmlFor="cl-phone">
          <input id="cl-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="(214) 978-6445" className={inputCls} />
        </Field>
        <Field label="Home size" htmlFor="cl-home">
          <input id="cl-home" name="homeSize" maxLength={120} autoComplete="off" placeholder="3 bed / 2 bath in Dallas" className={inputCls} />
        </Field>

        {campaign.extraField === "date" && (
          <Field label={campaign.key === "holiday-ready" ? "When guests arrive" : "First date you need us"} htmlFor="cl-date">
            <input id="cl-date" name="preferredDate" type="date" className={inputCls} />
          </Field>
        )}
        {campaign.extraField === "referral" && (
          <>
            <Field label="Neighbor you're referring" htmlFor="cl-ref" required>
              <input id="cl-ref" name="referralName" required maxLength={120} autoComplete="off" placeholder="Their name" className={inputCls} />
            </Field>
            <Field label="Neighbor's email" htmlFor="cl-ref-email">
              <input id="cl-ref-email" name="referralEmail" type="email" maxLength={255} autoComplete="off" placeholder="neighbor@email.com" className={inputCls} />
            </Field>
            <Field label="Neighbor's phone" htmlFor="cl-ref-phone">
              <input id="cl-ref-phone" name="referralPhone" type="tel" maxLength={40} autoComplete="off" placeholder="(214) 555-0123" className={inputCls} />
            </Field>
          </>
        )}
      </div>

      {campaign.extraField === "referral" && (
        <label className="mt-4 flex items-start gap-3 rounded-2xl border border-border/70 bg-secondary/30 p-4 text-sm text-foreground">
          <input type="checkbox" name="referralConsent" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-border" />
          <span>
            My neighbor knows I'm sharing their contact details and is happy to hear from Astro Maids. We send one
            friendly message mentioning you, and nothing more unless they reply. Please give at least an email or a
            phone number.
          </span>
        </label>
      )}

      <div className="mt-4">
        <Field label="Anything else we should know" htmlFor="cl-msg">
          <textarea id="cl-msg" name="message" rows={3} maxLength={2000} placeholder="Pets, gate codes, dates to avoid…" className={`${inputCls} min-h-[96px]`} />
        </Field>
      </div>

      <ContactPrefPicker className="mt-4" value={contactPref} onChange={setContactPref} />

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <button
          type="submit"
          disabled={sending}
          className="tap-target inline-flex items-center justify-center gap-2 rounded-full bg-accent text-accent-foreground px-8 py-3.5 font-bold shadow-brand hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? "Sending…" : campaign.primaryCta} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="text-sm text-muted-foreground inline-flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-brand" /> No spam, no obligation. Reply within one business hour.
        </p>
      </div>
    </form>
  );
}
