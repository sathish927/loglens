import { ImageResponse } from "next/og";

export const alt = "LogLens — Turn Chaos into Clarity";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background:
            "radial-gradient(circle at 82% 20%, #9A2533 0%, #4F0F19 42%, #2A060C 100%)",
          color: "#FFF1EA",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              width: "14px",
              height: "14px",
              borderRadius: "999px",
              background: "#EF6B72",
            }}
          />
          <span
            style={{
              fontSize: "24px",
              fontWeight: 700,
              color: "#FFC9B5",
              letterSpacing: "-0.02em",
            }}
          >
            LogLens
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "18px",
            fontSize: "76px",
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
          }}
        >
          <span>Turn Chaos into</span>
          <span style={{ color: "#FFC9B5", fontStyle: "italic" }}>
            Clarity.
          </span>
        </div>

        <div
          style={{
            marginTop: "24px",
            fontSize: "28px",
            color: "rgba(255,241,234,0.82)",
            maxWidth: "820px",
          }}
        >
          Structured log analytics and automated root-cause diagnostics pipeline
          on AWS.
        </div>
      </div>
    ),
    { ...size }
  );
}
