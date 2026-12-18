/**
 * What comes along with a report without the person typing it: which visitor they are in the
 * analytics, and the build that was on their screen in the simulator.
 *
 * Neither is shown on the board. They go to `issues/{id}/privado/contexto`, which only the admin
 * reads -- see firestore.rules, which checks both shapes again.
 */

declare global {
  interface Window {
    /** Comes from https://analytics.latam-tools.com.br/lt.js. Absent when blocked, or on localhost. */
    lt?: {
      id(): string | null;
      track(name: string, props?: Record<string, unknown>): void;
    };
  }
}

export type ReportContext = { visitorId?: string; buildUrl?: string };

/**
 * Only a share link of the simulator, in its canonical form. The address comes from outside and
 * ends up as a link the admin clicks and an agent opens, so anything else is dropped. The token's
 * alphabet has no character that could carry markup or a sentence.
 */
const BUILD_URL = /^https:\/\/simulador\.latam-tools\.com\.br\/s\/[A-Za-z0-9.$-]+\/$/;
const BUILD_URL_MAX = 8300;

export function isBuildUrl(value: unknown): value is string {
  return typeof value === "string" && value.length <= BUILD_URL_MAX && BUILD_URL.test(value);
}

/**
 * The simulator's "Reportar" link hands the build over as `#build=<address>`. In the fragment,
 * and not in the query, because a fragment is never sent to a server nor written to its logs.
 */
export function buildFromHash(hash: string): string | null {
  const raw = /^#build=(.+)$/.exec(hash)?.[1];
  if (!raw) return null;
  try {
    const url = decodeURIComponent(raw);
    return isBuildUrl(url) ? url : null;
  } catch {
    return null; // a mangled escape
  }
}

/** Null for anybody who refused the cookie notice, or whose browser blocked the script. */
export const visitorId = (): string | null => window.lt?.id() ?? null;
