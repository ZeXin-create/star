"use client";

import { useState } from "react";
import { apiFetch, type AlbumDetail } from "@/lib/api";
import { dispatchCoupleRitualStart } from "@/lib/couple-ritual";
import { useAuthStore } from "@/store/useAuthStore";
import { hapticSuccess } from "@/lib/haptic";
import { stellarToast } from "@/lib/toast";
import { btnPrimary, btnSecondary, glassCardStatic, inputBase } from "@/lib/ui";
import EmptyState from "@/components/EmptyState";
import BtnLoadingLabel from "@/components/BtnLoadingLabel";
import StarOrbitLink from "@/components/StarOrbitLink";
import UnbindConfirmModal from "@/components/UnbindConfirmModal";
import FlowField from "@/components/FlowField";
import { useT } from "@/components/I18nProvider";

interface PartnerPanelProps {
  album: AlbumDetail;
  onUpdate: (album: AlbumDetail) => void;
}

export default function PartnerPanel({ album, onUpdate }: PartnerPanelProps) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [partnerEmail, setPartnerEmail] = useState("");
  const [isBinding, setIsBinding] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ripple, setRipple] = useState(false);
  const [showUnbind, setShowUnbind] = useState(false);
  const [orbitLink, setOrbitLink] = useState<{
    fromName: string;
    toName: string;
    fromBirthday?: string | null;
    toBirthday?: string | null;
  } | null>(null);

  const handleBind = async () => {
    if (!partnerEmail.trim()) return;

    setIsBinding(true);
    setError(null);

    const { data, error: apiError } = await apiFetch<{ album: AlbumDetail }>(
      `/api/albums/${album.id}/partner`,
      {
        method: "POST",
        body: JSON.stringify({ email: partnerEmail.trim() }),
      },
    );

    if (apiError || !data?.album) {
      setError(apiError ?? t("partner.bindFailed"));
      setIsBinding(false);
      return;
    }

    onUpdate(data.album);
    setPartnerEmail("");
    setIsBinding(false);
    hapticSuccess([20, 40, 20]);
    stellarToast.partnerLinked();
    dispatchCoupleRitualStart(data.album.id);
    setOrbitLink({
      fromName: user?.nickname ?? user?.email ?? t("common.me"),
      toName: data.album.partner_nickname ?? partnerEmail.trim(),
      fromBirthday: user?.birthday,
      toBirthday: data.album.partner_birthday,
    });
  };

  const handleRemove = async () => {
    setIsRemoving(true);
    setError(null);

    const { data, error: apiError } = await apiFetch<{ album: AlbumDetail }>(
      `/api/albums/${album.id}/partner`,
      { method: "DELETE" },
    );

    if (apiError || !data?.album) {
      setError(apiError ?? t("partner.unbindFailed"));
      setIsRemoving(false);
      setShowUnbind(false);
      return;
    }

    onUpdate(data.album);
    setIsRemoving(false);
    setShowUnbind(false);
  };

  const copyInviteCode = async () => {
    if (!album.invite_code) return;
    await navigator.clipboard.writeText(album.invite_code);
    setCopied(true);
    setRipple(true);
    stellarToast.inviteCopied();
    setTimeout(() => {
      setCopied(false);
      setRipple(false);
    }, 2000);
  };

  if (!album.is_owner) {
    return (
      <div className={`p-4 ${glassCardStatic}`}>
        <p className="text-sm text-fg-muted">{t("partner.collaboratorHint")}</p>
      </div>
    );
  }

  return (
    <div className={`relative space-y-4 p-4 ${glassCardStatic}`}>
      {orbitLink && (
        <StarOrbitLink
          fromName={orbitLink.fromName}
          toName={orbitLink.toName}
          fromBirthday={orbitLink.fromBirthday}
          toBirthday={orbitLink.toBirthday}
          onComplete={() => setOrbitLink(null)}
        />
      )}
      <div>
        <h3 className="text-sm font-medium text-fg">{t("partner.title")}</h3>
        <p className="mt-1 text-xs text-fg-subtle">{t("partner.subtitle")}</p>
      </div>

      {album.partner_user_id ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">
            {t("partner.boundPartner")}
            {album.partner_nickname ?? t("common.user")}
          </p>
          <button
            type="button"
            onClick={() => setShowUnbind(true)}
            disabled={isRemoving}
            className="text-xs text-danger hover:text-danger disabled:opacity-50"
          >
            <BtnLoadingLabel loading={isRemoving} loadingText={t("partner.unbinding")}>
              {t("partner.unbind")}
            </BtnLoadingLabel>
          </button>
        </div>
      ) : (
        <>
          {album.invite_code && (
            <div>
              <p className="mb-1 text-xs text-fg-muted">{t("partner.inviteCode")}</p>
              <div className="flex items-center gap-2">
                <code
                  className={`flex-1 px-3 py-2 font-mono text-lg tracking-widest text-accent ${glassCardStatic} ${
                    ripple ? "invite-ripple" : ""
                  }`}
                >
                  {album.invite_code}
                </code>
                <button type="button" onClick={copyInviteCode} className={btnSecondary}>
                  {copied ? t("common.copied") : t("common.copy")}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="partner-email" className="text-xs text-fg-muted">
              {t("partner.bindByEmail")}
            </label>
            <div className="flex gap-2">
              <FlowField className="flex-1">
                <input
                  id="partner-email"
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleBind();
                    }
                  }}
                  placeholder="partner@example.com"
                  className={`${inputBase} !py-2 !text-sm`}
                />
              </FlowField>
              <button
                type="button"
                disabled={isBinding || !partnerEmail.trim()}
                onClick={() => void handleBind()}
                className={`${btnPrimary} !px-4 !py-2 !text-sm`}
              >
                <BtnLoadingLabel loading={isBinding} loadingText={t("partner.binding")}>
                  {t("partner.bind")}
                </BtnLoadingLabel>
              </button>
            </div>
          </div>
        </>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}

      <UnbindConfirmModal
        isOpen={showUnbind}
        onClose={() => setShowUnbind(false)}
        onConfirm={() => void handleRemove()}
        isLoading={isRemoving}
      />
    </div>
  );
}

/** Standalone form for joining an album from dashboard */
export function JoinAlbumForm({ onJoined }: { onJoined?: () => void }) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [inviteCode, setInviteCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [orbitLink, setOrbitLink] = useState<{
    fromName: string;
    toName: string;
    fromBirthday?: string | null;
    toBirthday?: string | null;
  } | null>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    setIsJoining(true);
    setError(null);
    setNotFound(false);

    const {
      data,
      error: apiError,
      status,
    } = await apiFetch<{ album: AlbumDetail }>("/api/albums/join", {
      method: "POST",
      body: JSON.stringify({ invite_code: inviteCode.trim().toUpperCase() }),
    });

    if (apiError || !data?.album) {
      setError(apiError ?? t("partner.joinFailed"));
      setNotFound(status === 404);
      setIsJoining(false);
      return;
    }

    setInviteCode("");
    setIsJoining(false);
    stellarToast.partnerLinked();
    dispatchCoupleRitualStart(data.album.id);
    setOrbitLink({
      fromName: user?.nickname ?? user?.email ?? t("common.me"),
      toName: data.album.name,
      fromBirthday: user?.birthday,
      toBirthday: data.album.partner_birthday,
    });
    onJoined?.();
  };

  return (
    <>
      {orbitLink && (
        <StarOrbitLink
          fromName={orbitLink.fromName}
          toName={orbitLink.toName}
          fromBirthday={orbitLink.fromBirthday}
          toBirthday={orbitLink.toBirthday}
          onComplete={() => setOrbitLink(null)}
        />
      )}
      <form onSubmit={handleJoin} className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="join-code" className="mb-1 block text-xs text-fg-muted">
            {t("partner.joinLabel")}
          </label>
          <FlowField className="w-40">
            <input
              id="join-code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="ABCD1234"
              maxLength={8}
              className={`font-mono text-sm tracking-widest ${inputBase} !py-2`}
            />
          </FlowField>
        </div>
        <button
          type="submit"
          disabled={isJoining || !inviteCode.trim()}
          className={btnSecondary}
        >
          <BtnLoadingLabel loading={isJoining} loadingText={t("partner.joining")}>
            {t("partner.join")}
          </BtnLoadingLabel>
        </button>
        {notFound ? (
          <EmptyState
            className="w-full py-6"
            icon="🚪"
            variant="coalesce"
            title={t("partner.joinNotFoundTitle")}
            description={t("partner.joinNotFoundDesc")}
          />
        ) : (
          error && <p className="w-full text-xs text-danger">{error}</p>
        )}
      </form>
    </>
  );
}
