"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo } from "react";
import { btnGhost, btnPrimary, btnSecondary, glassCardStatic } from "@/lib/ui";
import Modal from "@/components/Modal";
import { useT } from "@/components/I18nProvider";
import { trackEvent } from "@/lib/analytics";
import { stellarToast } from "@/lib/toast";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PaymentModal({ isOpen, onClose }: PaymentModalProps) {
  const t = useT();

  const plans = useMemo(
    () => [
      {
        id: "monthly",
        name: t("payment.monthlyName"),
        price: "¥19",
        period: t("payment.monthlyPeriod"),
        features: [
          t("payment.monthlyF1"),
          t("payment.monthlyF2"),
          t("payment.monthlyF3"),
          t("payment.monthlyF4"),
        ],
      },
      {
        id: "yearly",
        name: t("payment.yearlyName"),
        price: "¥168",
        period: t("payment.yearlyPeriod"),
        features: [t("payment.yearlyF1"), t("payment.yearlyF2"), t("payment.yearlyF3")],
        highlighted: true,
      },
      {
        id: "lifetime",
        name: t("payment.lifetimeName"),
        price: "¥398",
        period: t("payment.lifetimePeriod"),
        features: [t("payment.lifetimeF1"), t("payment.lifetimeF2")],
      },
    ],
    [t],
  );

  useEffect(() => {
    if (isOpen) trackEvent("payment_modal_opened");
  }, [isOpen]);

  const handleChoosePlan = () => {
    stellarToast.info(t("payment.comingSoon"));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-3xl" panelClassName="p-8">
      <h2 className="mb-2 text-center font-serif text-2xl text-fg">
        {t("payment.title")}
      </h2>
      <p className="mb-8 text-center text-sm text-fg-muted">{t("payment.subtitle")}</p>

      <div className="grid gap-4 sm:grid-cols-3">
        {plans.map((plan, index) => (
          <div
            key={plan.id}
            className={`p-5 ${glassCardStatic} ${
              plan.highlighted ? "border-violet-400/50 bg-violet-500/10" : ""
            }`}
          >
            <h3 className="font-medium text-fg">{plan.name}</h3>
            <p className="mt-2">
              <span className="text-2xl font-semibold text-fg">{plan.price}</span>
              <span className="text-sm text-fg-muted">{plan.period}</span>
            </p>
            <ul className="mt-4 space-y-2">
              {plan.features.map((f) => (
                <li key={f} className="text-xs text-fg-muted">
                  ✦ {f}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleChoosePlan}
              style={{ "--glow-index": index } as CSSProperties}
              className={`mt-5 w-full ${
                plan.highlighted ? btnPrimary : btnSecondary
              } !py-2 !text-sm`}
            >
              {t("payment.choosePlan")}
            </button>
          </div>
        ))}
      </div>

      <button type="button" onClick={onClose} className={`${btnGhost} mt-6 w-full`}>
        {t("payment.later")}
      </button>
    </Modal>
  );
}
