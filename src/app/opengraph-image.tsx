import { ImageResponse } from "next/og";

export const alt =
  "星忆录 Stellar Memories — 银河情侣相册 / Couple albums under the stars";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#030014",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(124,58,237,0.35), transparent 55%)",
        }}
      />
      {[
        [120, 140],
        [980, 180],
        [240, 480],
        [860, 420],
        [540, 120],
        [700, 520],
      ].map(([left, top], i) => (
        <div
          key={`${left}-${top}`}
          style={{
            position: "absolute",
            left,
            top,
            width: i % 2 === 0 ? 4 : 3,
            height: i % 2 === 0 ? 4 : 3,
            borderRadius: "50%",
            background: i % 3 === 0 ? "#fbbf24" : "#a78bfa",
            opacity: 0.75,
          }}
        />
      ))}
      <div
        style={{
          fontSize: 88,
          lineHeight: 1,
          color: "#fbbf24",
          marginBottom: 20,
        }}
      >
        ✦
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 20,
        }}
      >
        <div
          style={{
            fontSize: 56,
            fontWeight: 700,
            color: "#f0eeff",
            letterSpacing: "0.08em",
          }}
        >
          星忆录
        </div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 600,
            color: "#a78bfa",
            letterSpacing: "0.12em",
          }}
        >
          Stellar Memories
        </div>
      </div>
      <div
        style={{
          marginTop: 32,
          fontSize: 24,
          color: "rgba(240,238,255,0.82)",
          maxWidth: 900,
          textAlign: "center",
          lineHeight: 1.5,
        }}
      >
        银河情侣相册 — 书本翻页的仪式感，星空下的沉浸感
      </div>
      <div
        style={{
          marginTop: 14,
          fontSize: 20,
          color: "rgba(167,139,250,0.88)",
          maxWidth: 900,
          textAlign: "center",
          lineHeight: 1.45,
        }}
      >
        Couple albums under the stars — book spreads & immersive galaxy
      </div>
    </div>,
    { ...size },
  );
}
