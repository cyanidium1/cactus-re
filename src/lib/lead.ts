export type LeadInput = {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  /** "buy" | "rent", only from the menu form (old "sideBar" context) */
  selectedOption?: string;
  /** listing page URL, only from the property page (old "objectPage" context) */
  pageURL?: string;
};

export const PHONE_RE = /^\+\d+$/;
export const EMAIL_RE = /^[\w-]+(\.[\w-]+)*@([\w-]+\.)+[a-zA-Z]{2,7}$/;

/** Phone without spaces/brackets/dashes, so "+355 68 557 70 16" passes the old "+digits" rule. */
export function normalizePhone(phone: string): string {
  return phone.replace(/[\s()\-.]/g, "");
}

export function validateLead(input: LeadInput): { ok: true } | { ok: false; field: "phone" | "email" } {
  const phone = normalizePhone(input.phone ?? "");
  if (!PHONE_RE.test(phone)) return { ok: false, field: "phone" };
  if (input.email && !EMAIL_RE.test(input.email.trim())) return { ok: false, field: "email" };
  return { ok: true };
}

/** Same text the old modal sent to the Telegram group. */
export function formatLeadMessage(d: LeadInput): string {
  const phone = normalizePhone(d.phone ?? "");
  return `${d.name ? d.name : "Имя не указано"} заинтересован в ${d?.selectedOption ? d.selectedOption : ""} ${d?.pageURL ? d.pageURL : ""}. Телефон: ${phone}${d.email ? ", email: " + d.email : ""}${d.message ? ", сообщение: " + d.message : ""}`;
}
