import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { CONTACTS_PATH, readContacts, SEED_PATH, splitContacts } from "./seed-files.mjs";

describe("splitContacts", () => {
  it("moves the contact out of the item and keys it by card id", () => {
    const { publicItems, contacts } = splitContacts([
      { id: "a", titulo: "with", contato: "someone@example.com" },
      { id: "b", titulo: "without" },
    ]);

    expect(publicItems).toEqual([
      { id: "a", titulo: "with" },
      { id: "b", titulo: "without" },
    ]);
    expect(contacts).toEqual({ a: "someone@example.com" });
  });
});

describe("readContacts", () => {
  it("is empty on a machine without the private file", () => {
    expect(readContacts("data/does-not-exist.local.json")).toEqual({});
  });
});

describe("what git tracks", () => {
  // Booleans and ids only: a failure here is printed in a public CI log.
  it("has no contact in the committed seed", () => {
    const text = readFileSync(SEED_PATH, "utf8");
    const withContact = JSON.parse(text).filter((item) => "contato" in item);

    expect(withContact.map((item) => item.id)).toEqual([]);
    expect(/[\w.+-]+@[\w-]+\.\w/.test(text)).toBe(false);
  });

  it("ignores the file the contacts go to", () => {
    // Exits non-zero, and so throws, when the path is not ignored.
    expect(() => execFileSync("git", ["check-ignore", "-q", CONTACTS_PATH])).not.toThrow();
  });
});
