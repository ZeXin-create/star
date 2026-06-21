"use client";

import { X } from "lucide-react";

export interface KbdHelpItem {
  keys: string[];
  label: string;
}

interface KbdHelpPanelProps {
  title?: string;
  items: KbdHelpItem[];
  onDismiss: () => void;
  className?: string;
}

export default function KbdHelpPanel({
  title = "键盘快捷键",
  items,
  onDismiss,
  className = "",
}: KbdHelpPanelProps) {
  return (
    <div
      className={`kbd-help-panel book-kbd-help rounded-xl border border-white/10 bg-black/60 p-3 backdrop-blur-md ${className}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-fg">{title}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 text-fg-subtle hover:text-fg-muted"
          aria-label="关闭"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <ul className="space-y-1 text-[10px] text-fg-muted sm:text-xs">
        {items.map((item) => (
          <li key={item.label}>
            {item.keys.map((key) => (
              <kbd key={key} className="mr-1 rounded bg-white/10 px-1.5 py-0.5 font-mono">
                {key}
              </kbd>
            ))}
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
