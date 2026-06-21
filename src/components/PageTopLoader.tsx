"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Central rotating star-orbit loader on route change. */
export default function PageTopLoader() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const prev = useRef(pathname);

  useEffect(() => {
    if (prev.current === pathname) return;
    prev.current = pathname;

    setVisible(true);
    setProgress(0);
    const t1 = setTimeout(() => setProgress(72), 90);
    const t2 = setTimeout(() => setProgress(100), 340);
    const t3 = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 580);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      className="star-orbit-loader pointer-events-none fixed inset-0 z-[200] flex items-center justify-center"
      aria-hidden
    >
      <div
        className="star-orbit-loader-ring"
        style={{ "--orbit-progress": `${progress}%` } as React.CSSProperties}
      >
        <span className="star-orbit-loader-core">✦</span>
      </div>
    </div>
  );
}
