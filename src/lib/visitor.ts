const VISITOR_KEY = "stellar_visitor_key";

export function getVisitorKey(): string {
  if (typeof window === "undefined") return "";
  try {
    let key = localStorage.getItem(VISITOR_KEY);
    if (!key) {
      key =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `v-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(VISITOR_KEY, key);
    }
    return key;
  } catch {
    return `v-${Date.now()}`;
  }
}
