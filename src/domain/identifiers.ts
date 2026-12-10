/**
 * Public identifiers.
 *
 * Tree public IDs appear in URLs and QR codes, so they must be stable,
 * non-sequential (they reveal nothing about record counts) and easy to read
 * aloud or retype. Crockford base32 omits I, L, O and U to avoid confusion.
 */

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TREE_ID_PREFIX = "EGX-T-";
const TREE_ID_LENGTH = 6;

export const TREE_PUBLIC_ID_PATTERN = /^EGX-T-[0-9A-HJKMNP-TV-Z]{6}$/;

export function isTreePublicId(value: string): boolean {
  return TREE_PUBLIC_ID_PATTERN.test(value);
}

/**
 * Reads a tree ID as a person might type it: any case, surrounding spaces, and
 * the letters Crockford base32 reads as digits (O as 0; I and L as 1). Returns
 * the canonical ID, or null when it cannot be one.
 */
export function normalizeTreePublicId(raw: string): string | null {
  const upper = raw.trim().toUpperCase();
  const match = /^EGX-T-([0-9A-Z]{6})$/.exec(upper);
  if (!match) return null;
  const body = match[1]!.replace(/O/g, "0").replace(/[IL]/g, "1");
  const id = TREE_ID_PREFIX + body;
  return isTreePublicId(id) ? id : null;
}

/**
 * Generates `EGX-T-XXXXXX` (32^6 ≈ 1.07 billion combinations). Uniqueness is
 * enforced by a database constraint; callers retry on the rare collision.
 */
export function generateTreePublicId(
  randomBytes: (length: number) => Uint8Array = (length) =>
    crypto.getRandomValues(new Uint8Array(length)),
): string {
  const bytes = randomBytes(TREE_ID_LENGTH);
  let id = "";
  for (const byte of bytes) {
    // 256 is a multiple of 32, so `byte % 32` is unbiased.
    id += CROCKFORD_ALPHABET[byte % 32];
  }
  return TREE_ID_PREFIX + id;
}

export const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Lowercase, ASCII, hyphen-separated slug derived from a project name. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
