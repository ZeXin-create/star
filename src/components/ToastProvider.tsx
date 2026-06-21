"use client";

import { Toaster } from "react-hot-toast";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

const iconClass = "h-4 w-4 shrink-0";

export default function ToastProvider() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 2800,
        className: "stellar-toast",
        success: {
          icon: (
            <CheckCircle2
              className={`${iconClass} text-emerald-400 toast-icon-success`}
            />
          ),
        },
        error: {
          icon: <AlertCircle className={`${iconClass} text-danger toast-icon-error`} />,
        },
        loading: {
          icon: <Info className={`${iconClass} text-accent btn-loading-orbit`} />,
        },
      }}
    />
  );
}
