import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "服务条款 | 星忆录",
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <div className="relative min-h-screen bg-app px-6 py-16 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="type-link text-sm text-accent">
          ← 返回首页
        </Link>
        <h1 className="type-title mt-8 text-fg">服务条款</h1>
        <p className="type-body-sm mt-4 text-fg-muted">
          服务条款全文筹备中。使用星忆录即表示你同意以善意方式上传内容，并尊重他人隐私与版权。
        </p>
        <p className="type-body-sm mt-3 text-fg-subtle">
          付费功能与退款细则将在正式开通会员时在此更新。
        </p>
      </div>
    </div>
  );
}
