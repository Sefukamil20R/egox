import type { Source } from "@/domain/assistant";

/** A unit of retrievable text. `text` is shown word for word; `searchText` is what is indexed. */
export type Passage = { key: string; text: string; searchText: string; source: Source };

export function makePassage(key: string, text: string, source: Source): Passage {
  return {
    key,
    text,
    searchText: [source.title, source.section ?? "", text].join("\n"),
    source,
  };
}
