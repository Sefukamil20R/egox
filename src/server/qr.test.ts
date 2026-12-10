import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/env", () => ({
  getServerEnv: () => ({ appBaseUrl: { origin: "https://egox.example", source: "configured" } }),
}));

const { qrMatrix, treeQr } = await import("./qr");

describe("tree QR codes", () => {
  it("encode only the canonical profile URL", () => {
    const qr = treeQr("EGX-T-W4NZ2A");
    expect(qr?.url).toBe("https://egox.example/trees/EGX-T-W4NZ2A");
  });

  it("refuse anything that is not a tree public ID", () => {
    expect(treeQr("../admin")).toBeNull();
    expect(treeQr("EGX-T-W4NZ2")).toBeNull();
  });

  it("draw a square matrix with finder patterns in three corners", () => {
    const { size, path } = qrMatrix("https://egox.example/trees/EGX-T-W4NZ2A");
    expect(size).toBeGreaterThanOrEqual(21);
    expect((size - 17) % 4).toBe(0);
    for (const corner of ["M0 0h1", `M${size - 1} 0h1`, `M0 ${size - 1}h1`]) {
      expect(path).toContain(corner);
    }
  });
});
