"use client";

import { useEffect } from "react";
import { notifyPwaUpdateReady } from "@/components/PwaUpdatePrompt";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    if (!("serviceWorker" in navigator)) return;

    let registration: ServiceWorkerRegistration | undefined;

    const watchInstalling = (worker: ServiceWorker) => {
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          notifyPwaUpdateReady();
        }
      });
    };

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        registration = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          notifyPwaUpdateReady();
        }

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (installing) watchInstalling(installing);
        });

        const interval = window.setInterval(
          () => {
            void reg.update();
          },
          60 * 60 * 1000,
        );

        return () => window.clearInterval(interval);
      })
      .catch(() => {
        // SW registration optional (localhost / unsupported)
      });

    const onControllerChange = () => {
      // New worker took control after skipWaiting
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return null;
}
