"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch, type AuthUser } from "@/lib/api";
import { usePreventDuplicate } from "@/hooks/usePreventDuplicate";
import { useAuthStore } from "@/store/useAuthStore";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { ThemeModeToggle } from "@/components/ThemeModeProvider";
import { useT } from "@/components/I18nProvider";
import { btnPrimary, glassCardStatic, inputBase } from "@/lib/ui";
import AuthStardustOverlay from "@/components/AuthStardustOverlay";
import FlowField from "@/components/FlowField";

export default function RegisterPage() {
  const t = useT();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { isSubmitting, guard } = usePreventDuplicate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    await guard(async () => {
      const { data, error: apiError } = await apiFetch<{
        token: string;
        refresh_token?: string;
        user: AuthUser;
      }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, nickname }),
      });

      if (apiError || !data) {
        setError(apiError ?? t("auth.registerFailed"));
        return;
      }

      useAuthStore.getState().completeSession(data.user, data.token, data.refresh_token);
      router.replace("/dashboard");
    });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app px-4">
      <AuthStardustOverlay />
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <ThemeModeToggle />
        <LocaleSwitcher />
      </div>
      <div className={`relative z-10 w-full max-w-md p-8 ${glassCardStatic}`}>
        <Link href="/" className="type-body-sm text-fg">
          {t("auth.backToHome")}
        </Link>
        <h1 className="type-display mt-6 text-fg">{t("auth.registerTitle")}</h1>
        <p className="type-body-sm mt-2 text-fg-muted">{t("auth.registerSubtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="nickname" className="mb-1 block text-sm text-fg-muted">
              {t("auth.nickname")}
            </label>
            <FlowField>
              <input
                id="nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className={inputBase}
                placeholder={t("auth.nicknamePlaceholder")}
              />
            </FlowField>
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-fg-muted">
              {t("auth.email")}
            </label>
            <FlowField>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputBase}
                placeholder="you@example.com"
              />
            </FlowField>
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm text-fg-muted">
              {t("auth.password")}
            </label>
            <FlowField>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputBase}
              />
            </FlowField>
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`${btnPrimary} w-full`}
          >
            <BtnLoadingLabel loading={isSubmitting} loadingText={t("auth.registering")}>
              {t("auth.register")}
            </BtnLoadingLabel>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-fg-subtle">
          {t("auth.hasAccount")}{" "}
          <Link href="/auth/login" className="text-accent hover:text-accent">
            {t("auth.loginLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
