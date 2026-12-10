import { describe, expect, it, vi } from "vitest";
import { decodeQrPath, decodeQrPng } from "../../tests/support/decode-qr";

vi.mock("@/server/env", () => ({
  getServerEnv: () => ({ appBaseUrl: { origin: "https://egox.example", source: "configured" } }),
}));

const { qrMatrix, qrPng, qrSvgDocument, treeProfileUrl, treeQr } = await import("./qr");

const URL = "https://egox.example/trees/EGX-T-W4NZ2A";

describe("tree QR codes", () => {
  it("encode only the canonical profile URL, built from APP_BASE_URL", () => {
    expect(treeProfileUrl("EGX-T-W4NZ2A")).toBe(URL);
    expect(treeQr("EGX-T-W4NZ2A")?.url).toBe(URL);
  });

  it("refuse anything that is not a canonical tree public ID", () => {
    for (const id of ["../admin", "EGX-T-W4NZ2", "egx-t-w4nz2a", "EGX-T-W4NZ2A?x=1"]) {
      expect(treeQr(id)).toBeNull();
    }
  });

  it("draw a square matrix with finder patterns in three corners", () => {
    const { size, path } = qrMatrix(URL);
    expect((size - 17) % 4).toBe(0);
    for (const corner of ["M0 0h1", `M${size - 1} 0h1`, `M0 ${size - 1}h1`]) {
      expect(path).toContain(corner);
    }
  });

  it("scan back to the profile URL as drawn on the page", () => {
    const { size, path } = qrMatrix(URL);
    expect(decodeQrPath(path, size)).toBe(URL);
  });

  it("scan back to the profile URL from the downloadable PNG", async () => {
    const png = await qrPng(URL);
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(decodeQrPng(png)).toBe(URL);
  });

  it("make a standalone SVG with the same modules and an escaped title", () => {
    const svg = qrSvgDocument(URL, 'Tree <"A&B">');
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain(qrMatrix(URL).path);
    expect(svg).toContain("<title>Tree &#60;&#34;A&#38;B&#34;&#62;</title>");
  });
});

describe("without a public origin", () => {
  it("produces no code rather than a localhost or guessed URL", async () => {
    vi.resetModules();
    vi.doMock("@/server/env", () => ({ getServerEnv: () => ({ appBaseUrl: null }) }));
    const qr = await import("./qr");
    expect(qr.treeProfileUrl("EGX-T-W4NZ2A")).toBeNull();
    expect(qr.treeQr("EGX-T-W4NZ2A")).toBeNull();
  });
});
