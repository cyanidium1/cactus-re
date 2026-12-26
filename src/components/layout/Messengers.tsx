import { TelegramIcon, WhatsAppIcon } from "@/components/ui/icons";
import { telegramHref, whatsappHref } from "@/lib/messenger";
import { cn } from "@/lib/cn";

/**
 * WhatsApp and Telegram, side by side wherever there is a contact button.
 * "pills": two equal buttons with names; "icons": two round buttons next to another button.
 * Clicks are counted by the page-wide listener in Analytics.
 */
export function Messengers({ text, variant = "pills", className, iconClassName }: { text?: string; variant?: "pills" | "icons"; className?: string; iconClassName?: string }) {
  const items = [
    { name: "WhatsApp", href: whatsappHref(text), Icon: WhatsAppIcon, color: "text-[#128c4b] dark:text-[#25d366]" },
    { name: "Telegram", href: telegramHref(text), Icon: TelegramIcon, color: "text-[#1d87c4] dark:text-[#38aee8]" },
  ];
  const pills = variant === "pills";
  return (
    <div className={cn(pills ? "grid grid-cols-2 gap-2" : "flex shrink-0 items-center gap-2", className)} data-messengers>
      {items.map(({ name, href, Icon, color }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={pills ? undefined : name}
          title={pills ? undefined : name}
          className={cn(
            pills ? "btn btn-outline w-full px-3" : "grid size-10 shrink-0 place-items-center rounded-full border border-black/10 transition-colors hover:border-[#16a34a] dark:border-white/15",
            !pills && color,
            !pills && iconClassName,
          )}
          data-messenger={name.toLowerCase()}
        >
          <Icon size={18} className={pills ? color : undefined} />
          {pills && name}
        </a>
      ))}
    </div>
  );
}
