import "server-only";
import QRCode from "qrcode";
import { isTreePublicId } from "@/domain/identifiers";
import { getServerEnv } from "@/server/env";

export type QrMatrix = {
  /** The URL the code opens. */
  url: string;
  /** Modules per side, without the quiet zone. */
  size: number;
  /** One SVG path drawing every dark module, in module units. */
  path: string;
};

/** Draws a QR code for any text as a single path of unit squares. */
export function qrMatrix(text: string): Omit<QrMatrix, "url"> {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const { size, data } = modules;
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (data[row * size + col]) path += `M${col} ${row}h1v1h-1z`;
    }
  }
  return { size, path };
}

/**
 * QR code for a tree's tag. It encodes only the canonical public profile URL,
 * built from APP_BASE_URL (never a request header), so a tag carries no record
 * data. Returns null when no public origin is configured.
 */
export function treeQr(publicId: string): QrMatrix | null {
  if (!isTreePublicId(publicId)) return null;
  const base = getServerEnv().appBaseUrl;
  if (!base) return null;
  const url = `${base.origin}/trees/${publicId}`;
  return { url, ...qrMatrix(url) };
}
