import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2A060C",
          borderRadius: "8px",
        }}
      >
        <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4L29 27H3L16 4Z"
            stroke="#FFC9B5"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M16 14L21 23H11L16 14Z" fill="#EF6B72" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
