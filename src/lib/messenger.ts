import { CONTACTS } from "@/lib/contacts";

/** Chat links with the text already typed in: the listing's title and link, plus whatever was asked. */
export const whatsappHref = (text?: string) => (text ? `${CONTACTS.whatsapp}&text=${encodeURIComponent(text)}` : CONTACTS.whatsapp);
export const telegramHref = (text?: string) => (text ? `${CONTACTS.telegram}?text=${encodeURIComponent(text)}` : CONTACTS.telegram);

/** Title + absolute link of a listing; browser only (without `pageURL` it is the page the visitor is on). */
export function listingText(about?: string, pageURL?: string): string {
  const { origin, pathname } = window.location;
  return [about, pageURL ? new URL(pageURL, origin).href : origin + pathname].filter(Boolean).join("\n");
}
