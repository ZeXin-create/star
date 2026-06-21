"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { modalBackdrop, modalPanel } from "@/lib/ui";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  panelClassName?: string;
  maxWidth?: string;
  ariaLabelledBy?: string;
  /** When true, backdrop click closes instead of shake (e.g. nav menus). */
  closeOnBackdrop?: boolean;
  backdropAriaLabel?: string;
}

export default function Modal({
  isOpen,
  onClose,
  children,
  panelClassName = "",
  maxWidth = "max-w-lg",
  ariaLabelledBy,
  closeOnBackdrop = false,
  backdropAriaLabel = "Close dialog",
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [shaking, setShaking] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusTrap(isOpen && mounted && !exiting, panelRef);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setExiting(false);
      document.body.style.overflow = "hidden";
    } else if (mounted) {
      setExiting(true);
      document.body.style.overflow = "";
      exitTimer.current = setTimeout(() => {
        setMounted(false);
        setExiting(false);
      }, 280);
    }
    return () => {
      document.body.style.overflow = "";
      if (exitTimer.current) clearTimeout(exitTimer.current);
    };
  }, [isOpen, mounted]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const handleBackdropClick = useCallback(() => {
    if (closeOnBackdrop) {
      onClose();
      return;
    }
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
    setShaking(true);
    shakeTimer.current = setTimeout(() => setShaking(false), 450);
  }, [closeOnBackdrop, onClose]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-modal flex items-center justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-opacity duration-200 ${
        isOpen && !exiting ? "opacity-100" : "opacity-0"
      }`}
    >
      <button
        type="button"
        className={`${modalBackdrop} ${exiting ? "modal-backdrop-exit" : ""}`}
        onClick={handleBackdropClick}
        aria-label={backdropAriaLabel}
        tabIndex={-1}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        className={`${modalPanel} w-full ${maxWidth} ${panelClassName} ${
          shaking ? "modal-panel-shake" : ""
        } ${exiting ? "modal-panel-exit" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}
