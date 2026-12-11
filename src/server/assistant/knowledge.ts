import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_INFO,
  PROJECT_STATUSES,
  PROJECT_STATUS_INFO,
} from "@/domain/project";
import { TREE_STATUSES, TREE_STATUS_INFO } from "@/domain/tree";
import { makePassage, type Passage } from "./passages";

/**
 * The curated, version-controlled part of the knowledge base: E-GOX notes and
 * summaries of external publications in `content/knowledge`, plus guides built
 * from the app's own vocabulary. Project and tree records are not here: they
 * are read from the database for every question (see `record-passages.ts`).
 */

export const KNOWLEDGE_DIR = join(process.cwd(), "content", "knowledge");
export const KNOWLEDGE_PAGE = "/about#knowledge";

export type KnowledgeDocument = {
  id: string;
  title: string;
  publisher: string;
  kind: "note" | "publication";
  url: string | null;
  publishedAt: string | null;
  accessedAt: string | null;
  licence: string | null;
  sections: { heading: string; text: string }[];
};

const unquote = (value: string) => value.trim().replace(/^"(.*)"$/s, "$1");

/** Parses one knowledge file: `key: value` frontmatter, then `## Section` blocks. */
export function parseKnowledgeFile(raw: string, file: string): KnowledgeDocument {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match?.[1] || match[2] === undefined) throw new Error(`${file}: missing frontmatter`);
  const meta = new Map<string, string>();
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(":");
    if (at > 0) meta.set(line.slice(0, at).trim(), unquote(line.slice(at + 1)));
  }
  const required = (key: string) => {
    const value = meta.get(key);
    if (!value) throw new Error(`${file}: frontmatter needs "${key}"`);
    return value;
  };
  const kind = required("kind");
  if (kind !== "note" && kind !== "publication") throw new Error(`${file}: unknown kind ${kind}`);
  const url = meta.get("url") ?? null;
  if (kind === "publication" && (!url || !url.startsWith("https://"))) {
    throw new Error(`${file}: a publication needs its original https URL`);
  }

  const sections = match[2]
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [heading = "", ...body] = block.split(/\r?\n/);
      return { heading: heading.trim(), text: body.join(" ").replace(/\s+/g, " ").trim() };
    })
    .filter((section) => section.text.length > 0);
  if (sections.length === 0) throw new Error(`${file}: no sections`);

  return {
    id: required("id"),
    title: required("title"),
    publisher: required("publisher"),
    kind,
    url,
    publishedAt: meta.get("publishedAt") ?? null,
    accessedAt: meta.get("accessedAt") ?? null,
    licence: meta.get("licence") ?? null,
    sections,
  };
}

export function documentPassages(doc: KnowledgeDocument): Passage[] {
  return doc.sections.map((section, i) =>
    makePassage(`${doc.kind}:${doc.id}#${i + 1}`, section.text, {
      id: `${doc.kind}:${doc.id}`,
      kind: doc.kind,
      title: doc.title,
      publisher: doc.publisher,
      section: section.heading,
      href: doc.kind === "note" ? KNOWLEDGE_PAGE : null,
      url: doc.url,
    }),
  );
}

/** Guides written from the app's own vocabulary, so they can never disagree with it. */
export function guidePassages(): Passage[] {
  const guide = (section: string, text: string, href: string) =>
    makePassage(`guide:${section}`, text, {
      id: "guide:vocabulary",
      kind: "guide",
      title: "What E-GOX labels mean",
      publisher: "E-GOX",
      section,
      href,
      url: null,
    });
  return [
    guide(
      "Project statuses",
      "Every project has one status. " +
        PROJECT_STATUSES.map(
          (s) => `${PROJECT_STATUS_INFO[s].label}: ${PROJECT_STATUS_INFO[s].description}`,
        ).join(" "),
      "/about#project-status",
    ),
    guide(
      "Tree statuses",
      "Every tree has one status, taken from its latest monitoring visit. " +
        TREE_STATUSES.map(
          (s) => `${TREE_STATUS_INFO[s].label}: ${TREE_STATUS_INFO[s].description}`,
        ).join(" "),
      KNOWLEDGE_PAGE,
    ),
    guide(
      "Project categories",
      "Projects are grouped into six categories. " +
        PROJECT_CATEGORIES.map(
          (c) => `${PROJECT_CATEGORY_INFO[c].label}: ${PROJECT_CATEGORY_INFO[c].description}`,
        ).join(" "),
      "/projects",
    ),
  ];
}

let cached: KnowledgeDocument[] | undefined;

/** The knowledge files, read and validated once per process. */
export function loadKnowledgeDocuments(dir = KNOWLEDGE_DIR): KnowledgeDocument[] {
  if (dir === KNOWLEDGE_DIR && cached) return cached;
  // The files are traced explicitly (`outputFileTracingIncludes` in next.config.ts),
  // so the bundler is told not to trace these dynamic paths, which would pull in the whole project.
  const docs = readdirSync(/* turbopackIgnore: true */ dir)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) =>
      parseKnowledgeFile(
        readFileSync(
          /* turbopackIgnore: true */ join(/* turbopackIgnore: true */ dir, file),
          "utf8",
        ),
        file,
      ),
    );
  const ids = new Set<string>();
  for (const doc of docs) {
    if (ids.has(doc.id)) throw new Error(`Duplicate knowledge id ${doc.id}`);
    ids.add(doc.id);
  }
  if (dir === KNOWLEDGE_DIR) cached = docs;
  return docs;
}

export function staticPassages(): Passage[] {
  return [...guidePassages(), ...loadKnowledgeDocuments().flatMap(documentPassages)];
}
