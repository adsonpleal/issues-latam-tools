// The two files the migration data lives in, and the line between them.
//
// data/seed-issues.json is committed, and this repository is public. The people
// behind those cards answered a private form, so how to reach them goes to a
// file git ignores instead: `{ [card id]: contact }`.

import { existsSync, readFileSync } from "node:fs";

export const SEED_PATH = "data/seed-issues.json";
export const CONTACTS_PATH = "data/seed-contacts.local.json";

/** Takes `contato` off every item, and returns the contacts keyed by card id. */
export function splitContacts(items) {
  const contacts = {};
  const publicItems = items.map(({ contato, ...item }) => {
    if (contato) contacts[item.id] = contato;
    return item;
  });
  return { publicItems, contacts };
}

/** The private half, or `{}` on a machine that does not have it. */
export function readContacts(path = CONTACTS_PATH) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}
