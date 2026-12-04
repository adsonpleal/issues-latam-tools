/**
 * The five latam-tools.com.br projects, in the order they appear in the
 * filters.
 *
 * The keys are the `projeto` values stored on a card, so they keep the spelling
 * the database uses. The labels are read by visitors and stay in Portuguese.
 *
 * A retired project stays in this table. Every card ever filed carries one of
 * these slugs, and `isProject` is what lets `src/lib/issues.ts` parse a card at
 * all -- drop the slug and the cards that point at it stop being readable, which
 * is a worse answer than showing the history of a project that is over. What a
 * retired project loses is `reportable`: see `REPORTABLE_SLUGS`.
 */
export const PROJECTS = {
  mercado: {
    name: "Mercado",
    description: "Preços e ofertas do mercado de jogadores",
    url: "https://mercado.latam-tools.com.br",
    color: "#3fa96c",
    /**
     * Retired on 2026-12-03: the official site put Cloudflare's bot protection
     * in front of the market, which made the price scraping the whole tool rested
     * on impossible. The site now serves a notice pointing at the official market.
     */
    reportable: false,
  },
  simulador: {
    name: "Simulador",
    description: "Simulador de dano",
    url: "https://simulador.latam-tools.com.br",
    color: "#d1683f",
  },
  recap: {
    name: "Recap",
    description: "Leitor de replays",
    url: "https://recap.latam-tools.com.br",
    color: "#7a5fd1",
  },
  visuais: {
    name: "Visuais",
    description: "Simulador de visuais",
    url: "https://visuais.latam-tools.com.br",
    color: "#3f6cd1",
  },
  calc: {
    name: "Calculadoras",
    description: "Diadema, EXP, martelo e memorável",
    url: "https://calc.latam-tools.com.br",
    color: "#c9a227",
  },
} as const;

export type Project = keyof typeof PROJECTS;

export const PROJECT_SLUGS = Object.keys(PROJECTS) as Project[];

/**
 * The projects a visitor can file a card against.
 *
 * Narrower than `PROJECT_SLUGS` on purpose: the board still has to show, filter
 * and link the cards of a retired project, and only the form has to stop
 * offering it. A project with no `reportable` key is reportable -- the flag
 * marks the exception, so adding a project needs nothing here.
 */
export const REPORTABLE_SLUGS = PROJECT_SLUGS.filter((slug) => {
  const project = PROJECTS[slug];
  return !("reportable" in project) || project.reportable;
});

export function isProject(value: unknown): value is Project {
  return typeof value === "string" && value in PROJECTS;
}

export function isReportable(value: unknown): value is Project {
  return isProject(value) && REPORTABLE_SLUGS.includes(value);
}

/**
 * An unknown `?projeto=` falls back to the whole board rather than a 404: the
 * link comes from outside, from sites we update at some other time, and taking
 * the page down over a stale slug would be worse than showing everything.
 */
export function parseProject(value: string | null): Project | null {
  return isProject(value) ? value : null;
}
