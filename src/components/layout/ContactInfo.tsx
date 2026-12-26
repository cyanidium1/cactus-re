import { CONTACTS } from "@/lib/contacts";
import { Messengers } from "./Messengers";
import { Socials } from "./Socials";

/** Contents of the "Связаться" modal: WhatsApp and Telegram first, then the phone and the other networks. */
export function ContactInfoView({ phoneLabel, messengersLabel, text }: { phoneLabel: string; messengersLabel: string; text?: string }) {
  return (
    <div data-place="contacts">
    <Messengers text={text} className="mb-5" />
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4">
      <dt className="text-sm text-[#5b6b68] dark:text-[#93a3a0]">{phoneLabel}</dt>
      <dd>
        <a href={CONTACTS.phoneHref} className="text-lg font-semibold whitespace-nowrap hover:text-[#16a34a]">
          {CONTACTS.phoneFooter}
        </a>
      </dd>
      <dt className="text-sm text-[#5b6b68] dark:text-[#93a3a0]">{messengersLabel}</dt>
      <dd>
        <Socials set="full" size="sm" className="flex-wrap" />
      </dd>
    </dl>
    </div>
  );
}
