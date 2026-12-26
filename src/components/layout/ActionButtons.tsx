"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@/components/ui/Modal";
import { RequestForm } from "@/components/forms/RequestForm";
import { ContactInfoView } from "./ContactInfo";
import { Phone } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { track } from "@/lib/analytics";

/** "Оставить заявку" button + its form modal. */
export function RequestButton({
  context,
  className,
  label,
  children,
  pageURL,
  about,
  onDone,
  ariaLabel,
  ...rest
}: {
  context: "menu" | "property";
  className?: string;
  label?: string;
  children?: React.ReactNode;
  /** listing link for a request sent from somewhere else (a card) */
  pageURL?: string;
  /** listing title, for the chat links in the form */
  about?: string;
  /** after a sent request (e.g. also close the photo viewer it was opened from) */
  onDone?: () => void;
  ariaLabel?: string;
} & Record<`data-${string}`, unknown>) {
  const t = useTranslations("modal");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className ?? "btn btn-primary"}
        aria-label={ariaLabel}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const place = e.currentTarget.closest<HTMLElement>("[data-place]")?.dataset.place ?? context;
          track("request_open", { place, listing: /\/property\/([\w.-]+)/.exec(pageURL ?? "")?.[1] });
          setOpen(true);
        }}
        {...rest}
      >
        {children ?? label ?? t("submitRequest")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("submitRequest")} closeLabel={t("close")}>
        <RequestForm
          context={context}
          pageURL={pageURL}
          about={about}
          onDone={() => {
            setOpen(false);
            onDone?.();
          }}
        />
      </Modal>
    </>
  );
}

/** "Связаться" button + phone/messengers modal. */
export function ContactButton({ className, children, withIcon = true, text, ...rest }: { className?: string; children?: React.ReactNode; withIcon?: boolean; /** typed into the chat: the listing */ text?: string } & Record<`data-${string}`, unknown>) {
  const t = useTranslations("modal");
  const tp = useTranslations("property");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={cn(className ?? "btn btn-outline")}
        onClick={(e) => {
          track("contact_open", { place: e.currentTarget.closest<HTMLElement>("[data-place]")?.dataset.place ?? "page" });
          setOpen(true);
        }}
        {...rest}
      >
        {withIcon && <Phone size={17} />}
        {children ?? tp("btnContactUS")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("contactUs")} closeLabel={t("close")}>
        <ContactInfoView phoneLabel={t("phone")} messengersLabel={t("messengers")} text={text} />
      </Modal>
    </>
  );
}
