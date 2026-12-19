"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@/components/ui/Modal";
import { RequestForm } from "@/components/forms/RequestForm";
import { ContactInfoView } from "./ContactInfo";
import { Phone } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** "Оставить заявку" button + its form modal. */
export function RequestButton({
  context,
  className,
  label,
  children,
  pageURL,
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
export function ContactButton({ className, children, withIcon = true, ...rest }: { className?: string; children?: React.ReactNode; withIcon?: boolean } & Record<`data-${string}`, unknown>) {
  const t = useTranslations("modal");
  const tp = useTranslations("property");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={cn(className ?? "btn btn-outline")} onClick={() => setOpen(true)} {...rest}>
        {withIcon && <Phone size={17} />}
        {children ?? tp("btnContactUS")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("contactUs")} closeLabel={t("close")}>
        <ContactInfoView phoneLabel={t("phone")} messengersLabel={t("messengers")} />
      </Modal>
    </>
  );
}
