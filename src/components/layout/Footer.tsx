import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/Logo";
import { ChevronRight, CodeSiteIcon, Mail, MapPin, Phone } from "@/components/ui/icons";
import { CONTACTS, DEVELOPER_URL } from "@/lib/contacts";
import { ContactButton } from "./ActionButtons";
import { Socials } from "./Socials";

export async function Footer() {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const year = new Date().getFullYear();
  const linkCls = "flex items-center gap-1 text-[#5b6b68] transition-colors hover:text-[#16a34a] dark:text-[#93a3a0] dark:hover:text-[#4ade80]";

  return (
    <footer data-place="footer" className="mt-12 border-t border-black/5 bg-[#eef2f0] dark:border-white/10 dark:bg-black">
      <div className="container-x grid gap-8 py-10 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.2fr]">
        <div>
          <Link href="/" aria-label="Cactus Real Estate" className="inline-block text-[#11693d] dark:text-white">
            <Logo className="h-8 w-auto" />
          </Link>
          <p className="mt-5 text-sm tracking-wide text-[#5b6b68] uppercase dark:text-[#93a3a0]">{tn("phrase")}</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wider text-[#5b6b68] uppercase dark:text-[#93a3a0]">{t("usefulLinks")}</h2>
          <ul className="mt-5 flex flex-col gap-3">
            <li>
              <Link href="/privacy" className={linkCls}>
                <ChevronRight size={16} /> {t("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/" className={linkCls}>
                <ChevronRight size={16} /> {t("listing")}
              </Link>
            </li>
            <li>
              <ContactButton className={linkCls} withIcon={false}>
                <ChevronRight size={16} /> {t("contacts")}
              </ContactButton>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wider text-[#5b6b68] uppercase dark:text-[#93a3a0]">{t("contactDetails")}</h2>
          <ul className="mt-5 flex flex-col gap-4 text-[#33413e] dark:text-[#cfd8d5]">
            <li className="flex gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-[#11693d] dark:text-[#4ade80]" />
              <div>
                <p>{t("address")}</p>
                <a href={CONTACTS.mapUrl} target="_blank" rel="noopener noreferrer" className="text-[#11693d] hover:underline dark:text-[#4ade80]">
                  {t("viewOnMap")}
                </a>
              </div>
            </li>
            <li className="flex items-center gap-3">
              <Mail size={20} className="shrink-0 text-[#11693d] dark:text-[#4ade80]" />
              <a href={`mailto:${CONTACTS.email}`} className="break-all hover:text-[#16a34a]">
                {CONTACTS.email}
              </a>
            </li>
            <li className="flex items-center gap-3">
              <Phone size={20} className="shrink-0 text-[#11693d] dark:text-[#4ade80]" />
              <a href={CONTACTS.phoneHref} className="whitespace-nowrap hover:text-[#16a34a]">
                {CONTACTS.phone}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-black/5 dark:border-white/10">
        <div
          className="container-x flex flex-col items-center gap-5 py-5 md:flex-row md:justify-between"
          style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}
        >
          <p className="text-sm text-[#5b6b68] dark:text-[#93a3a0]">
            {`2023–${year} ${t("rights")}`}
          </p>
          <div className="flex flex-col items-center gap-6 md:flex-row md:gap-10">
            <Socials set="full" size="sm" />
            {/* Standard code-site.art credit, same as on every client site. */}
            <div className="text-[#33413e] dark:text-[#cfd8d5]" data-credit="code-site">
              <p className="mb-1 text-[8px] leading-[120%] font-medium uppercase">{t("createdBy")}:</p>
              <a
                href={DEVELOPER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[13px] leading-[120%] font-medium whitespace-nowrap uppercase transition-colors hover:text-[#16a34a]"
              >
                CODE-SITE.ART <CodeSiteIcon className="mb-1" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
