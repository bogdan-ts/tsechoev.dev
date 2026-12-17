import { profile } from "../lib/profile";

export function Welcome() {
  return (
    <div className="welcome">
      <div className="intro">
        <h1>
          I’m Bogdan<span className="accent">.</span>
        </h1>
        <p className="intro-role">Senior Full-Stack Engineer · 7+ years</p>
        <p className="intro-description">
          I build SaaS products and AI tools with React, TypeScript, Python and PostgreSQL.
        </p>
      </div>
      <p className="muted">Type help for available commands. Tab completes commands.</p>
      <noscript>
        <p>
          Enable JavaScript to enter commands. You can also download my CV as{" "}
          <a href={profile.resumeHref}>PDF</a> or{" "}
          <a
            href={profile.resumeMarkdownHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Markdown CV in a new tab"
          >
            Markdown
          </a>
          , or <a href={`mailto:${profile.email}`}>email me</a>.
        </p>
      </noscript>
    </div>
  );
}
