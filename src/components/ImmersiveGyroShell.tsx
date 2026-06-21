"use client";

import { useCallback } from "react";
import { useGyroscopeParallax } from "@/hooks/useGyroscopeParallax";
import { btnGhost, btnSecondary } from "@/lib/ui";
import { stellarToast } from "@/lib/toast";

interface ImmersiveGyroShellProps {
  children: React.ReactNode;
  label?: string;
  className?: string;
}

export default function ImmersiveGyroShell({
  children,
  label = "3D 场景",
  className = "",
}: ImmersiveGyroShellProps) {
  const { tilt, requestPermission, isActive } = useGyroscopeParallax(true);

  const enableGyro = useCallback(async () => {
    const ok = await requestPermission();
    if (ok) {
      stellarToast.info("陀螺仪沉浸已开启，转动设备浏览");
    } else {
      stellarToast.error("无法启用陀螺仪，请检查权限");
    }
  }, [requestPermission]);

  const tryVr = useCallback(async () => {
    const nav = navigator as Navigator & {
      xr?: { isSessionSupported: (m: string) => Promise<boolean> };
    };
    if (!nav.xr?.isSessionSupported) {
      stellarToast.info("此设备不支持 WebXR，已为你保留陀螺仪模式");
      void enableGyro();
      return;
    }
    try {
      const supported = await nav.xr.isSessionSupported("immersive-vr");
      if (!supported) {
        stellarToast.info("VR 模式不可用，请使用陀螺仪浏览");
        void enableGyro();
        return;
      }
      stellarToast.info("WebXR 可用 — 完整 VR 会话将在后续版本接入");
      void enableGyro();
    } catch {
      void enableGyro();
    }
  }, [enableGyro]);

  return (
    <div className={`relative ${className}`}>
      <div
        className="h-full w-full transition-transform duration-75"
        style={{
          transform: isActive
            ? `perspective(900px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
            : undefined,
        }}
      >
        {children}
      </div>
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
        {!isActive ? (
          <button
            type="button"
            onClick={() => void enableGyro()}
            className={`${btnSecondary} !px-2 !py-1 !text-[10px]`}
          >
            📱 陀螺仪
          </button>
        ) : (
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-200">
            陀螺仪开
          </span>
        )}
        <button
          type="button"
          onClick={() => void tryVr()}
          className={`${btnGhost} !px-2 !py-1 !text-[10px]`}
        >
          🥽 VR
        </button>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 z-10 text-[10px] text-fg-subtle">
        {label} · {isActive ? "转动设备浏览" : "可开启陀螺仪沉浸"}
      </p>
    </div>
  );
}
