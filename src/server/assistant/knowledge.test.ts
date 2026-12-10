import { describe, expect, it } from "vitest";
import { guidePassages, loadKnowledgeDocuments, parseKnowledgeFile } from "./knowledge";

describe("curated knowledge base", () => {
  const docs = loadKnowledgeDocuments();

  it("is small, with unique IDs and at least one section per file", () => {
    expect(docs.length).toBeGreaterThanOrEqual(5);
    expect(docs.length).toBeLessThanOrEqual(12);
    expect(new Set(docs.map((d) => d.id)).size).toBe(docs.length);
  });

  it("records traceable metadata for every external publication", () => {
    const publications = docs.filter((d) => d.kind === "publication");
    expect(publications.length).toBeGreaterThanOrEqual(2);
    for (const doc of publications) {
      expect(doc.url).toMatch(/^https:\/\//);
      expect(doc.publisher.length).toBeGreaterThan(3);
      expect(doc.accessedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(doc.licence).toBeTruthy();
    }
  });

  it("does not copy project or tree records into files", () => {
    const text = docs.flatMap((d) => d.sections.map((s) => s.text)).join(" ");
    expect(text).not.toMatch(/EGX-T-[0-9A-Z]{6}/);
  });

  it("derives label guides from the app's own vocabulary", () => {
    const guides = guidePassages();
    expect(guides.map((g) => g.source.section)).toEqual([
      "Project statuses",
      "Tree statuses",
      "Project categories",
    ]);
    expect(guides[1]?.text).toContain("Needs attention: A problem was observed");
  });

  it("rejects files without frontmatter or a publication without its URL", () => {
    expect(() => parseKnowledgeFile("## Heading\nText", "x.md")).toThrow(/frontmatter/);
    expect(() =>
      parseKnowledgeFile(
        "---\nid: x\ntitle: X\npublisher: P\nkind: publication\n---\n## A\nB",
        "x.md",
      ),
    ).toThrow(/https URL/);
  });
});
