"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown, Sparkles } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import PaymentModal from "@/components/PaymentModal";
import { useT } from "@/components/I18nProvider";
import { btnPrimary, btnSecondary } from "@/lib/ui";

function FeatureItem({ text }: { text: string }) {
  return (
    <li className="feature-item group flex items-center gap-3 text-sm text-fg-muted">
      <Sparkles
        className="h-5 w-5 shrink-0 text-accent transition duration-[var(--duration-normal)] group-hover:text-warm"
        strokeWidth={1.5}
      />
      <span>{text}</span>
    </li>
  );
}

export default function HomePricing() {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const freeFeatures = [
    t("homePricing.freeFeature1"),
    t("homePricing.freeFeature2"),
    t("homePricing.freeFeature3"),
    t("homePricing.freeFeature4"),
  ];

  const paidFeatures = [
    t("homePricing.paidFeature1"),
    t("homePricing.paidFeature2"),
    t("homePricing.paidFeature3"),
    t("homePricing.paidFeature4"),
  ];

  const freeHref = user ? "/dashboard" : "/auth/register";
  const freeCta = user ? t("homePricing.freeCtaUser") : t("homePricing.freeCtaGuest");
  const paidCta = user ? t("homePricing.paidCtaUser") : t("homePricing.paidCtaGuest");

  return (
    <>
      <h2 className="type-title mb-8 text-center text-fg">{t("home.pricingTitle")}</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="pricing-card flex min-h-[24rem] flex-col rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm">
          <h3 className="text-lg font-medium text-fg">{t("homePricing.freeTier")}</h3>
          <p className="price-shimmer mt-2 text-3xl font-semibold text-fg">
            {t("homePricing.freePrice")}
          </p>
          <ul className="mt-6 flex-1 space-y-3">
            {freeFeatures.map((f) => (
              <FeatureItem key={f} text={f} />
            ))}
          </ul>
          <div className="mt-8 border-t border-[var(--color-border)] pt-6">
            <Link href={freeHref} className={`${btnSecondary} w-full !py-2.5 !text-sm`}>
              {freeCta}
            </Link>
          </div>
        </div>

        <div className="pricing-card pricing-card--featured relative flex min-h-[24rem] flex-col rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 shadow-[var(--shadow-glass)]">
          <Crown className="absolute right-4 top-4 h-5 w-5 text-warm" strokeWidth={1.5} />
          <h3 className="text-lg font-medium text-fg pr-8">
            {t("homePricing.paidTier")}
          </h3>
          <p className="price-shimmer mt-2 text-3xl font-semibold text-fg">
            ¥19
            <span className="text-base font-normal text-fg-muted">
              {t("homePricing.perMonth")}
            </span>
          </p>
          <ul className="mt-6 flex-1 space-y-3">
            {paidFeatures.map((f) => (
              <FeatureItem key={f} text={f} />
            ))}
          </ul>
          <div className="mt-8 border-t border-[var(--color-border)] pt-6">
            {user ? (
              <button
                type="button"
                onClick={() => setPaymentOpen(true)}
                className={`${btnPrimary} w-full !py-2.5 !text-sm`}
              >
                {paidCta}
              </button>
            ) : (
              <Link
                href="/auth/register"
                className={`${btnPrimary} w-full !py-2.5 !text-sm`}
              >
                {paidCta}
              </Link>
            )}
          </div>
        </div>
      </div>

      <PaymentModal isOpen={paymentOpen} onClose={() => setPaymentOpen(false)} />
    </>
  );
}
