import { CONTACTS } from "@/lib/contacts";
import { Socials } from "./Socials";

/** Contents of the old "Связаться" modal: phone + messengers. */
export function ContactInfoView({ phoneLabel, messengersLabel }: { phoneLabel: string; messengersLabel: string }) {
  return (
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
  );
}
