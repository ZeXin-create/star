import type { Locale } from "@/lib/i18n";

const ZH: Record<string, string> = {
  "0": "星辰链路中断，请检查星网连接",
  "404": "星尘飘向了未知深处",
  "403": "星门已关闭，暂无通行权限",
  "401": "星轨凭证已失效，请重新登录",
  "500": "银河暂时动荡，稍后再来",
  "502": "银河暂时动荡，稍后再来",
  "503": "银河暂时动荡，稍后再来",
  default: "星尘迷途，请稍后再试",
};

const EN: Record<string, string> = {
  "0": "Stellar link interrupted — check your connection",
  "404": "Stardust drifted into the unknown",
  "403": "The star gate is closed — access denied",
  "401": "Your star pass has expired — please sign in again",
  "500": "The galaxy is unsettled — try again soon",
  "502": "The galaxy is unsettled — try again soon",
  "503": "The galaxy is unsettled — try again soon",
  default: "Lost among the stardust — please try again",
};

export function romanticErrorMessage(
  status: number,
  fallback?: string | null,
  locale: Locale = "zh",
): string {
  const table = locale === "en" ? EN : ZH;
  const key = String(status);
  if (table[key]) return table[key];
  if (fallback && fallback !== "请求失败") return fallback;
  return table.default;
}
