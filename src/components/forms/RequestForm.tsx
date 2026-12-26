"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { EMAIL_RE, PHONE_RE, normalizePhone } from "@/lib/lead";
import { showToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { Messengers } from "@/components/layout/Messengers";
import { listingText } from "@/lib/messenger";
import { track } from "@/lib/analytics";

type Props = {
  /** "menu": with the Buy/Rent choice (old sideBar form); "property": sends the page URL (old objectPage form) */
  context: "menu" | "property" | "contact";
  onDone?: () => void;
  /** the listing this request is about, when the form is not on that listing's page */
  pageURL?: string;
  /** that listing's title: goes into the WhatsApp / Telegram message */
  about?: string;
};

const QUESTIONS = { property: ["available", "price", "documents", "viewing", "bargain"], other: ["pick", "documentsBuy", "sellMine"] } as const;

export function RequestForm({ context, onDone, pageURL, about }: Props) {
  const t = useTranslations("form");
  const tm = useTranslations("modal");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [option, setOption] = useState<"buy" | "rent">("buy");
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);

  const tq = useTranslations("questions");
  const questions = QUESTIONS[context === "property" ? "property" : "other"].map((k) => ({ k, text: tq(k) }));
  const lines = message.split("\n");
  const listing = context === "property" ? /\/property\/([\w.-]+)/.exec(pageURL ?? "")?.[1] : undefined;
  // the same question by chat: listing title and link (the form opens in the browser only there), then the message
  const chatText = [context === "property" ? listingText(about, pageURL) : "", message.trim()].filter(Boolean).join("\n");

  /** A tap adds the question as its own line, a second tap takes it out; typed text stays. */
  function toggleQuestion(k: string, text: string) {
    if (lines.includes(text)) return setMessage(lines.filter((l) => l !== text).join("\n"));
    track("quick_question", { place: "form", question: k, listing });
    setMessage(message.trim() ? `${message.trimEnd()}\n${text}` : text);
  }

  const phoneBad = (touched || phone !== "") && !PHONE_RE.test(normalizePhone(phone));
  const emailBad = email !== "" && !EMAIL_RE.test(email.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!PHONE_RE.test(normalizePhone(phone)) || emailBad) {
      showToast("error", t("toastFailure"));
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          message,
          selectedOption: context === "menu" ? option : undefined,
          pageURL: context === "property" ? (pageURL ? new URL(pageURL, window.location.origin).href : window.location.href) : undefined,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      track("lead_sent", { place: context, listing });
      showToast("success", t("toastSuccess"));
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
      setTouched(false);
      onDone?.();
    } catch {
      showToast("error", t("toastFailure"));
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-place="form">
      <Messengers text={chatText || undefined} />
      <div>
        <label className="label" htmlFor={`lead-name-${context}`}>{t("name")}</label>
        <div className="field">
          <input id={`lead-name-${context}`} name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={`lead-phone-${context}`}>
          {t("phone")} <span className="text-red-500">*</span>
        </label>
        <div className={cn("field", phoneBad && "!border-red-500")}>
          <input
            id={`lead-phone-${context}`}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("phonePlaceholder")}
            aria-invalid={phoneBad}
            aria-describedby={phoneBad ? `lead-phone-err-${context}` : undefined}
          />
        </div>
        {phoneBad && <p id={`lead-phone-err-${context}`} className="mt-1 text-sm text-red-500">{t("validPhone")}</p>}
      </div>
      <div>
        <label className="label" htmlFor={`lead-email-${context}`}>{t("email")}</label>
        <div className={cn("field", emailBad && "!border-red-500")}>
          <input id={`lead-email-${context}`} name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("emailPlaceholder")} aria-invalid={emailBad} />
        </div>
        {emailBad && <p className="mt-1 text-sm text-red-500">{t("validEmail")}</p>}
      </div>
      {context === "menu" && (
        <fieldset>
          <legend className="label">{tm("interestedIn")}</legend>
          <div className="flex gap-2" role="radiogroup">
            {(["buy", "rent"] as const).map((o) => (
              <button key={o} type="button" role="radio" aria-checked={option === o} className="chip flex-1 justify-center" onClick={() => setOption(o)}>
                {tm(o)}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor={`lead-msg-${context}`}>{t("message")}</label>
        <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label={t("message")} data-quick-questions>
          {questions.map(({ k, text }) => (
            <button key={k} type="button" className="chip !min-h-9 !px-3 !text-[13px]" aria-pressed={lines.includes(text)} onClick={() => toggleQuestion(k, text)}>
              {text}
            </button>
          ))}
        </div>
        <div className="field py-2.5">
          <textarea id={`lead-msg-${context}`} name="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("textareaPlaceholder")} className="resize-y" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary mt-1 w-full" disabled={sending}>
        {sending ? "…" : tm("submit")}
      </button>
    </form>
  );
}
