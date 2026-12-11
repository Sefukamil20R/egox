import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the E-GOX mark on a full lime tile (iOS rounds the corners). */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#b7f36b",
      }}
    >
      <svg width="132" height="132" viewBox="6 6 20 20">
        <path
          d="M9.5 22.5c0-7.6 5.6-12.6 14.4-12.8-.6 8.6-5.6 13.6-12.6 13.6"
          fill="none"
          stroke="#03201a"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M9.5 23.3 16.6 16" stroke="#03201a" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>,
    size,
  );
}
