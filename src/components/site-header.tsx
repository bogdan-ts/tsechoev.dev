import { SiteTitle } from "./site-title";
import { ThemeToggle } from "./theme-toggle";
import Link from "next/link";

export function SiteHeader({
  version,
}: {
  version: "terminal" | "simple" | "paperboat" | "rain-garden";
}) {
  return (
    <header className="site-header">
      <SiteTitle />
      <nav aria-label="Site version">
        <Link href="/" aria-current={version === "terminal" ? "page" : undefined}>
          Terminal
        </Link>
        <Link href="/profile/" aria-current={version === "simple" ? "page" : undefined}>
          Profile
        </Link>
        <Link
          className="site-project-link"
          href="/paperboat/"
          aria-description="A separate browser toy"
          aria-current={version === "paperboat" ? "page" : undefined}
        >
          Paperboat
        </Link>
        <Link href="/rain-garden/" aria-current={version === "rain-garden" ? "page" : undefined}>
          Rain Garden
        </Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}
