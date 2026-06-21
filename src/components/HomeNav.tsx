"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import Modal from "@/components/Modal";
import { ThemeModeToggle } from "@/components/ThemeModeProvider";
import { useT } from "@/components/I18nProvider";
import { btnGhost, btnSecondary, iconBtn } from "@/lib/ui";

type NavItem = {
  href: string;
  label: string;
  primary?: boolean;
  accent?: boolean;
  warm?: boolean;
};

function linkClass(item: NavItem, compact?: boolean) {
  const base = item.primary
    ? `${btnSecondary} pointer-events-auto !rounded-full`
    : `${btnGhost} pointer-events-auto`;
  const size = compact ? " !text-xs" : "";
  const tone = item.accent ? " text-accent" : item.warm ? " text-warm/90" : "";
  return `${base}${size}${tone}`;
}

function NavLinkSkeleton() {
  return (
    <div className="relative h-9 w-[4.5rem] overflow-hidden rounded-full bg-[var(--color-surface)]">
      <div className="shimmer absolute inset-0" />
    </div>
  );
}

function NavLoadingShell() {
  const t = useT();

  return (
    <>
      <nav
        className="hidden items-center gap-4 text-sm sm:flex"
        aria-busy="true"
        aria-label={t("nav.menu")}
      >
        <ThemeModeToggle disabled />
        <LocaleSwitcher />
        <NavLinkSkeleton />
        <NavLinkSkeleton />
        <NavLinkSkeleton />
      </nav>

      <div className="flex items-center gap-3 sm:hidden" aria-busy="true">
        <ThemeModeToggle disabled />
        <LocaleSwitcher />
        <button
          type="button"
          className={`${iconBtn} pointer-events-auto text-fg opacity-50`}
          disabled
          aria-label={t("nav.openMenu")}
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    </>
  );
}

export default function HomeNav() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);

  const items: NavItem[] = user
    ? [
        { href: "/galaxy", label: t("nav.galaxy") },
        { href: "/diary", label: t("nav.diary") },
        { href: "/time-capsule", label: t("nav.timeCapsule") },
        { href: "/dashboard", label: t("nav.dashboard"), primary: true },
      ]
    : [
        { href: "/galaxy", label: t("nav.galaxy") },
        { href: "/auth/login", label: t("nav.login") },
        { href: "/auth/register", label: t("nav.register"), primary: true },
      ];

  const closeMenu = () => setMenuOpen(false);

  if (isLoading) {
    return <NavLoadingShell />;
  }

  return (
    <>
      <nav
        className="hidden items-center gap-4 text-sm sm:flex"
        aria-label={t("nav.menu")}
      >
        <ThemeModeToggle />
        <LocaleSwitcher />
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={linkClass(item, !!user)}>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3 sm:hidden">
        <ThemeModeToggle />
        <LocaleSwitcher />
        <button
          type="button"
          className={`${iconBtn} pointer-events-auto text-fg`}
          onClick={() => setMenuOpen(true)}
          aria-label={t("nav.openMenu")}
          aria-expanded={menuOpen}
          aria-controls="home-nav-menu"
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden />
        </button>
      </div>

      <Modal
        isOpen={menuOpen}
        onClose={closeMenu}
        maxWidth="max-w-sm"
        panelClassName="!p-5"
        ariaLabelledBy="home-nav-menu-title"
        closeOnBackdrop
        backdropAriaLabel={t("modal.closeBackdrop")}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-nav-menu-title" className="type-title text-fg">
            {t("nav.menu")}
          </h2>
          <button
            type="button"
            className={`${iconBtn} -mr-2 text-fg-muted hover:text-fg`}
            onClick={closeMenu}
            aria-label={t("nav.closeMenu")}
          >
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <nav
          id="home-nav-menu"
          className="mt-5 flex flex-col gap-3"
          aria-label={t("nav.menu")}
        >
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${linkClass(item)} !w-full !justify-center !py-3`}
              onClick={closeMenu}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </Modal>
    </>
  );
}
