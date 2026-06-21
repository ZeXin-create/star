"use client";

import dynamic from "next/dynamic";
import Modal from "@/components/Modal";
import type { ConstellationData } from "@/lib/constellation";

const CoupleConstellationScene = dynamic(
  () => import("@/components/CoupleConstellationScene"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[min(70vh,520px)] items-center justify-center text-sm text-fg-subtle">
        星座加载中…
      </div>
    ),
  },
);

interface CoupleConstellationModalProps {
  open: boolean;
  onClose: () => void;
  data: ConstellationData | null;
}

export default function CoupleConstellationModal({
  open,
  onClose,
  data,
}: CoupleConstellationModalProps) {
  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      panelClassName="p-4 sm:p-6"
    >
      <h2 id="constellation-modal-title" className="mb-4 font-serif text-lg text-fg">
        星座故事
      </h2>
      {data ? (
        <CoupleConstellationScene
          data={data}
          className="h-[min(70vh,520px)] w-full overflow-hidden rounded-xl border border-white/10"
        />
      ) : (
        <p className="py-12 text-center text-sm text-fg-subtle">
          尚未生成专属星座，请在相册设置中创建
        </p>
      )}
    </Modal>
  );
}
