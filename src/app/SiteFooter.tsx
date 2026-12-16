import { t } from "../i18n";

const DISCORD = "https://discord.gg/JCXTqqWq9Q";
const REPO = "https://github.com/adsonpleal/issues-latam-tools";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        {t.moreTools}{" "}
        <a href="https://latam-tools.com.br" target="_blank" rel="noopener noreferrer">
          latam-tools.com.br
        </a>
        .
      </p>
      <p>
        {t.joinDiscord}{" "}
        <a href={DISCORD} target="_blank" rel="noopener noreferrer">
          Discord
        </a>
        . {t.openSource}{" "}
        <a href={REPO} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        .
      </p>
      <p>
        <a href="https://latam-tools.com.br/privacidade" target="_blank" rel="noopener noreferrer">
          {t.privacy}
        </a>
      </p>
    </footer>
  );
}
