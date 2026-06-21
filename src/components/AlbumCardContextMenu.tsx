"use client";

import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import { stellarToast } from "@/lib/toast";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { AlbumSummary } from "@/lib/api";

interface AlbumCardContextMenuProps {
  album: AlbumSummary | null;
  onClose: () => void;
  onDelete?: () => void;
}

export default function AlbumCardContextMenu({
  album,
  onClose,
  onDelete,
}: AlbumCardContextMenuProps) {
  const router = useRouter();

  if (!album) return null;

  return (
    <Modal isOpen onClose={onClose} maxWidth="max-w-xs">
      <p className="mb-1 truncate font-medium text-fg">{album.name}</p>
      <p className="mb-4 text-xs text-fg-subtle">选择操作</p>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          className={`${btnPrimary} w-full`}
          onClick={() => {
            onClose();
            router.push(`/album/${album.id}`);
          }}
        >
          编辑相册
        </button>
        <button
          type="button"
          className={`${btnGhost} w-full`}
          onClick={() => {
            onClose();
            router.push(`/album/${album.id}?mode=edit`);
          }}
        >
          管理照片
        </button>
        <button
          type="button"
          className={`${btnGhost} w-full text-accent`}
          onClick={async () => {
            onClose();
            try {
              await navigator.clipboard.writeText(
                `${window.location.origin}/share/${album.share_id}`,
              );
              stellarToast.linkCopied();
            } catch {
              stellarToast.error("复制失败");
            }
          }}
        >
          复制分享链接
        </button>
        <button
          type="button"
          className={`${btnGhost} w-full text-danger`}
          onClick={() => onDelete?.()}
        >
          移入回收站
        </button>
      </div>
    </Modal>
  );
}
