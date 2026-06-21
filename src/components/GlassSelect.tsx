"use client";

import { ChevronDown } from "lucide-react";
import { selectBase } from "@/lib/ui";

interface GlassSelectOption {
  value: string;
  label: string;
}

interface GlassSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: GlassSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

export default function GlassSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className = "",
  "aria-label": ariaLabel,
}: GlassSelectProps) {
  return (
    <div className={`glass-select-wrap relative ${className}`}>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className={selectBase}
      >
        {placeholder !== undefined && (
          <option value="" className="glass-select-option">
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="glass-select-option">
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle"
        strokeWidth={1.5}
        aria-hidden
      />
    </div>
  );
}
