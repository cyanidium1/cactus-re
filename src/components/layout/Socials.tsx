import { CONTACTS } from "@/lib/contacts";
import { FacebookIcon, InstagramIcon, Mail, Phone, TelegramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

const HEADER = [
  { label: "Facebook", href: CONTACTS.facebook, Icon: FacebookIcon },
  { label: "Instagram", href: CONTACTS.instagram, Icon: InstagramIcon },
  { label: "Telegram", href: CONTACTS.telegram, Icon: TelegramIcon },
  { label: "Phone", href: CONTACTS.phoneHref, Icon: Phone },
];

const FULL = [
  { label: "Telegram", href: CONTACTS.telegram, Icon: TelegramIcon },
  { label: "TikTok", href: CONTACTS.tiktok, Icon: TikTokIcon },
  { label: "Facebook", href: CONTACTS.facebook, Icon: FacebookIcon },
  { label: "Instagram", href: CONTACTS.instagram, Icon: InstagramIcon },
  { label: "Email", href: `mailto:${CONTACTS.email}`, Icon: Mail },
  { label: "WhatsApp", href: CONTACTS.whatsapp, Icon: WhatsAppIcon },
];

/** Round icons: header set (Facebook, Instagram, Telegram, phone) or the full footer/messenger set. */
export function Socials({ set = "header", className, size = "md" }: { set?: "header" | "full"; className?: string; size?: "sm" | "md" }) {
  const items = set === "header" ? HEADER : FULL;
  return (
    <ul className={cn("flex items-center gap-2", className)}>
      {items.map(({ label, href, Icon }) => {
        const external = href.startsWith("http");
        return (
          <li key={label}>
            <a
              href={href}
              aria-label={label}
              title={label}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={cn(
                "grid place-items-center rounded-full border border-black/10 text-[#33413e] transition-colors hover:border-[#16a34a] hover:bg-[#11693d] hover:text-white dark:border-white/15 dark:text-[#cfd8d5]",
                size === "sm" ? "size-8" : "size-9",
              )}
            >
              <Icon size={size === "sm" ? 15 : 17} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
