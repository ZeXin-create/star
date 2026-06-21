import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "隐私政策 | 星忆录",
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="relative min-h-screen bg-app px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="type-link text-sm text-accent">
          ← 返回首页
        </Link>
        <h1 className="type-title mt-8 text-fg">隐私政策</h1>
        <p className="type-body-sm mt-4 text-fg-muted">
          我们正在完善隐私政策全文。正式版本上线前，星忆录仅收集提供服务所必需的账号与相册数据，不会出售你的个人信息。
        </p>
        <p className="type-body-sm mt-3 text-fg-subtle">
          如有疑问，请发送邮件至{" "}
          <a href="mailto:hello@stellar-memories.app" className="type-link text-accent">
            hello@stellar-memories.app
          </a>
          。
        </p>
      </div>
    </div>
  );
}
