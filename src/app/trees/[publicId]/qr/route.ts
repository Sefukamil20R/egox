import { isTreePublicId } from "@/domain/identifiers";
import { getDb } from "@/server/db";
import { qrPng, qrSvgDocument, treeProfileUrl } from "@/server/qr";
import { getTreeProfile } from "@/server/repositories/trees";

/**
 * Downloadable QR code for a tree's tag: `?format=svg` (default) or `png`.
 * The code encodes only the tree's canonical profile URL. Unknown trees are
 * 404s, so the route cannot mint codes for arbitrary text.
 */
export async function GET(request: Request, { params }: RouteContext<"/trees/[publicId]/qr">) {
  const { publicId } = await params;
  const format = new URL(request.url).searchParams.get("format") ?? "svg";
  if (format !== "svg" && format !== "png") {
    return Response.json({ error: "format must be svg or png" }, { status: 400 });
  }
  if (!isTreePublicId(publicId)) {
    return Response.json({ error: "Not a tree ID" }, { status: 404 });
  }

  let exists: boolean;
  try {
    exists = (await getTreeProfile(await getDb(), publicId)) !== null;
  } catch (error) {
    console.error("QR route: tree lookup failed", error);
    return Response.json({ error: "Tree records are unavailable" }, { status: 503 });
  }
  if (!exists) return Response.json({ error: "Tree not found" }, { status: 404 });

  const url = treeProfileUrl(publicId);
  if (!url) {
    console.error("QR route: APP_BASE_URL is not configured");
    return Response.json({ error: "QR codes are unavailable" }, { status: 503 });
  }

  const filename = `egox-tree-${publicId}.${format}`;
  const headers = {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "public, max-age=3600",
  };
  if (format === "png") {
    const png = await qrPng(url);
    return new Response(new Uint8Array(png), {
      headers: { ...headers, "Content-Type": "image/png" },
    });
  }
  return new Response(qrSvgDocument(url, `QR code for tree ${publicId}: ${url}`), {
    headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
