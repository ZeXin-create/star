import { describe, expect, it } from "vitest";
import { getLocaleDir, getLocaleHtmlLang } from "@/lib/i18n";

describe("i18n locale helpers", () => {
  it("returns rtl for Arabic", () => {
    expect(getLocaleDir("ar")).toBe("rtl");
  });

  it("returns ltr for zh and en", () => {
    expect(getLocaleDir("zh")).toBe("ltr");
    expect(getLocaleDir("en")).toBe("ltr");
  });

  it("maps html lang codes", () => {
    expect(getLocaleHtmlLang("ar")).toBe("ar");
    expect(getLocaleHtmlLang("en")).toBe("en");
    expect(getLocaleHtmlLang("zh")).toBe("zh-CN");
  });
});
