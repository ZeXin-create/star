import { sanitizeUserText } from "@/lib/sanitize";

interface SafeTextProps {
  children: string | null | undefined;
  className?: string;
  as?: "span" | "p" | "div";
}

export default function SafeText({
  children,
  className,
  as: Tag = "span",
}: SafeTextProps) {
  const text = sanitizeUserText(children);
  if (!text) return null;
  return <Tag className={className}>{text}</Tag>;
}
