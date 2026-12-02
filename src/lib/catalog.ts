// The shop list the builder's search reads. It is filled from the server's
// database when the site opens (see shop.ts).
//
// Adding a charm or an attachment is a new row in the database (and, for an
// attachment, its model and picture in file storage). See Server/README.md.
export type CatalogKind = 'attachment' | 'charm';
export type CatalogItem = {
  id: string; // an attachment id or a charm id
  kind: CatalogKind;
  name: string;
  about: string;
  words: string; // extra words the search should match
  cents: number;
};

export const CATALOG: CatalogItem[] = [];

/**
 * Items of one kind (or all) that match every word typed. A typed word matches
 * the start of a word, so "sna" finds "snack" but "tin" does not find "valentine".
 */
export function searchCatalog(query: string, kind: CatalogKind | 'all'): CatalogItem[] {
  const typed = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return CATALOG.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    const words = `${item.name} ${item.about} ${item.words} ${item.kind}`.toLowerCase().split(/[^a-z0-9]+/);
    return typed.every((t) => words.some((w) => w.startsWith(t)));
  });
}
