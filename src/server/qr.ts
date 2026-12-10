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

/** Ink colour of printed and downloaded codes: near-black canopy green, high contrast on white. */
export const QR_INK = "#06231d";
/** Quiet zone, in modules, around downloaded codes (the QR specification asks for four). */
const QUIET_ZONE = 4;
/** Medium error correction: survives about 15% damage, keeps the code small. */
const ERROR_CORRECTION = "M";

/** Draws a QR code for any text as a single path of unit squares. */
export function qrMatrix(text: string): Omit<QrMatrix, "url"> {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: ERROR_CORRECTION });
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
 * The canonical public profile URL a tree's tag opens, built from
 * APP_BASE_URL (never a request header). Null when the ID is not a tree ID or
 * no public origin is configured.
 */
export function treeProfileUrl(publicId: string): string | null {
  if (!isTreePublicId(publicId)) return null;
  const base = getServerEnv().appBaseUrl;
  if (!base) return null;
  return `${base.origin}/trees/${publicId}`;
}

/** QR code for a tree's tag. It encodes only the profile URL, so a tag carries no record data. */
export function treeQr(publicId: string): QrMatrix | null {
  const url = treeProfileUrl(publicId);
  return url ? { url, ...qrMatrix(url) } : null;
}

/** A standalone SVG file of the code, with its quiet zone, sharp at any print size. */
export function qrSvgDocument(url: string, title: string): string {
  const { size, path } = qrMatrix(url);
  const box = size + QUIET_ZONE * 2;
  const escapedTitle = title.replace(/[<>&"]/g, (char) => `&#${char.charCodeAt(0)};`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QUIET_ZONE} ${-QUIET_ZONE} ${box} ${box}" width="1024" height="1024" shape-rendering="crispEdges">`,
    `<title>${escapedTitle}</title>`,
    `<rect x="${-QUIET_ZONE}" y="${-QUIET_ZONE}" width="${box}" height="${box}" fill="#ffffff"/>`,
    `<path d="${path}" fill="${QR_INK}"/>`,
    `</svg>`,
  ].join("");
}

/** A PNG of the code, 1024 px wide with its quiet zone, for labels and messages. */
export function qrPng(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: ERROR_CORRECTION,
    margin: QUIET_ZONE,
    width: 1024,
    color: { dark: QR_INK, light: "#ffffff" },
  });
}
