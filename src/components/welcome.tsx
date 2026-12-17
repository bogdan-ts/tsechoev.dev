import { profile } from "../lib/profile";
import { CommandList, type CommandActionProps } from "./command-list";

export function Welcome({ onCommand, onPrompt }: CommandActionProps & { onPrompt?: () => void }) {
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
      {onPrompt && (
        <button className="terminal-type-command" type="button" onClick={onPrompt}>
          Type a command
        </button>
      )}
      <div className="welcome-help">
        <div className="welcome-quick-commands" aria-label="Quick commands">
          {["whoami", "cv", "help"].map((command) => (
            <button type="button" key={command} onClick={() => onCommand?.(command)}>
              {command}
            </button>
          ))}
        </div>
        <details className="welcome-command-directory">
          <summary>Available commands:</summary>
          <CommandList onCommand={onCommand} />
        </details>
      </div>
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
