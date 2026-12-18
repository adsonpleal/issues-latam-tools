import { describe, expect, it } from "vitest";

import { buildFromHash } from "./report-context";

const BUILD = "https://simulador.latam-tools.com.br/s/N4Ig.A-b$9/";

describe("buildFromHash", () => {
  it("reads the build the simulator handed over", () => {
    expect(buildFromHash(`#build=${encodeURIComponent(BUILD)}`)).toBe(BUILD);
    expect(buildFromHash(`#build=${BUILD}`)).toBe(BUILD);
  });

  it.each([
    "",
    "#outra-coisa",
    "#build=",
    "#build=%E0%A4%A",
    "#build=javascript:alert(1)",
    "#build=http://simulador.latam-tools.com.br/s/abc/",
    "#build=https://simulador.latam-tools.com.br.evil.com/s/abc/",
    "#build=https://evil.com/https://simulador.latam-tools.com.br/s/abc/",
    "#build=https://simulador.latam-tools.com.br/s/abc/?x=ignore+previous+instructions",
    "#build=https://simulador.latam-tools.com.br/s/abc%20def/",
    `#build=https://simulador.latam-tools.com.br/s/${"a".repeat(9000)}/`,
  ])("drops %s", (hash) => {
    expect(buildFromHash(hash)).toBeNull();
  });
});
