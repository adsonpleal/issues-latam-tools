import { describe, expect, it } from "vitest";

import {
  PROJECTS,
  PROJECT_SLUGS,
  REPORTABLE_SLUGS,
  isProject,
  isReportable,
  parseProject,
} from "./projects";

/**
 * Retiring a project is two different things, and the board needs them apart.
 *
 * `mercado` was retired on 2026-12-03 and its four cards are still on the board.
 * Dropping the slug from `PROJECTS` would take those cards down with it --
 * `isProject` gates the parse in `src/lib/issues.ts` -- so what a retired project
 * loses is the option to report it, and nothing else.
 */
describe("a retired project", () => {
  it("is still a project, so its cards still parse and render", () => {
    expect(isProject("mercado")).toBe(true);
    expect(PROJECT_SLUGS).toContain("mercado");
    expect(PROJECTS.mercado.name).toBe("Mercado");
  });

  it("is still filterable, so its cards stay reachable from the board", () => {
    expect(parseProject("mercado")).toBe("mercado");
  });

  it("cannot be reported", () => {
    expect(isReportable("mercado")).toBe(false);
    expect(REPORTABLE_SLUGS).not.toContain("mercado");
  });
});

describe("every other project", () => {
  it("is reportable without having to say so", () => {
    expect(REPORTABLE_SLUGS).toEqual(PROJECT_SLUGS.filter((slug) => slug !== "mercado"));
  });

  it("keeps the form's fallback among the options", () => {
    expect(REPORTABLE_SLUGS).toContain("simulador");
  });
});

describe("isReportable", () => {
  it("refuses what is not a project at all", () => {
    expect(isReportable(null)).toBe(false);
    expect(isReportable("naoexiste")).toBe(false);
  });
});
