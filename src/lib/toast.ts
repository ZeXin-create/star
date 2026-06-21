import { createElement } from "react";
import toast from "react-hot-toast";
import { restoreAlbumFromTrash, ToastActionToast } from "@/components/ToastActionToast";

export const stellarToast = {
  uploadSuccess: () => toast.success("✨ 已收入星尘"),
  linkCopied: () => toast.success("星门链接已复制"),
  inviteCopied: () => toast.success("✨ 星门密钥已复制"),
  settingsSaved: () => toast.success("星语已更新"),
  partnerLinked: () => toast.success("两颗星已连线"),
  voiceSent: () => toast.success("星尘录音带已送出"),
  starMarked: () => toast.success("感谢你的星辰祝福"),
  albumCreated: () => toast.success("新相册已创建"),
  error: (msg: string) => toast.error(msg),
  info: (msg: string) => toast(msg),
  offlineQueued: () => toast("已离线保存，联网后自动同步"),

  withAction: (
    message: string,
    actionLabel: string,
    onAction: () => void | Promise<void>,
    duration = 6000,
  ) =>
    toast.custom(
      (t) =>
        createElement(ToastActionToast, {
          t,
          message,
          actionLabel,
          onAction,
        }),
      { duration },
    ),

  trashMoved: (albumId: string, albumName: string, onRestored?: () => void) =>
    toast.custom(
      (t) =>
        createElement(ToastActionToast, {
          t,
          message: `「${albumName}」已移入回收站`,
          actionLabel: "撤销",
          onAction: async () => {
            const ok = await restoreAlbumFromTrash(albumId);
            if (ok) {
              toast.success("相册已恢复");
              onRestored?.();
            } else {
              toast.error("恢复失败");
            }
          },
          secondaryLabel: "查看",
          onSecondary: () => {
            window.location.href = "/dashboard/trash";
          },
        }),
      { duration: 8000 },
    ),
};
