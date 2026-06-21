"use client";

import dynamic from "next/dynamic";
import { forwardRef } from "react";
import type { Book3DHandle, Book3DProps } from "@/components/book/BookCanvasInner";

export type { BookPage } from "@/types/book";
export type { Book3DHandle } from "@/components/book/BookCanvasInner";

if (typeof window !== "undefined") {
  void import("@/components/book/BookCanvasInner");
}

const BookCanvasInner = dynamic(() => import("@/components/book/BookCanvasInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[min(56vh,600px)] min-h-[400px] w-full animate-pulse items-center justify-center rounded-2xl bg-white/[0.03] text-sm text-fg-subtle sm:min-h-[460px]">
      书本加载中…
    </div>
  ),
});

const Book3D = forwardRef<Book3DHandle, Book3DProps>(function Book3D(props, ref) {
  return <BookCanvasInner ref={ref} {...props} />;
});

export default Book3D;
