"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { btnGhost, btnPrimary } from "@/lib/ui";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  reported: boolean;
}

export default class StellarErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null, reported: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[StellarErrorBoundary]", error, info.componentStack);
  }

  handleRefresh = () => {
    window.location.reload();
  };

  handleReport = async () => {
    const { error } = this.state;
    if (!error) return;

    try {
      const Sentry = await import("@sentry/browser");
      Sentry.captureException(error);
      this.setState({ reported: true });
    } catch {
      this.setState({ reported: true });
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg)] px-6 text-center">
        <div className="error-lost-stardust relative mb-8 text-6xl" aria-hidden>
          ✦<span className="absolute -left-6 top-4 text-2xl text-accent/60">✧</span>
          <span className="absolute -right-5 bottom-2 text-xl text-warm/50">✦</span>
        </div>
        <h1 className="font-serif text-2xl text-fg">星尘迷路了</h1>
        <p className="mt-2 max-w-sm text-sm text-fg-muted">
          页面渲染时遇到了意外，刷新页面通常可以恢复
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={this.handleRefresh}
            className={`${btnPrimary} !rounded-full`}
          >
            刷新页面
          </button>
          <button
            type="button"
            onClick={this.handleReport}
            disabled={this.state.reported}
            className={`${btnGhost} !rounded-full`}
          >
            {this.state.reported ? "已发送报告" : "发送错误报告"}
          </button>
        </div>
      </div>
    );
  }
}
