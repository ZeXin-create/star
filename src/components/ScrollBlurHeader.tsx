"use client";

import { useEffect, useState } from "react";

interface ScrollBlurHeaderProps {
  children: React.ReactNode;
  className?: string;
}

/** Mobile-friendly header that gains blur + shadow on scroll */
export default function ScrollBlurHeader({
  children,
  className = "",
}: ScrollBlurHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-sticky-header transition-all duration-300 ${
        scrolled
          ? "border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_72%,transparent)] shadow-[var(--shadow-glass)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      } ${className}`}
    >
      {children}
    </header>
  );
}
