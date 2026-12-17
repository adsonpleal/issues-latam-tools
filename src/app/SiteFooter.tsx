import { t } from "../i18n";

const LINKS = [
  { href: "https://latam-tools.com.br", label: t.moreTools },
  { href: "https://discord.gg/JCXTqqWq9Q", label: "Discord" },
  { href: "https://github.com/adsonpleal/issues-latam-tools", label: "GitHub" },
  { href: "https://latam-tools.com.br/privacidade", label: t.privacy },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      {LINKS.map(({ href, label }) => (
        <a key={href} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ))}
    </footer>
  );
}
