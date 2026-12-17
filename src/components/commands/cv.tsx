import { profile } from "../../lib/profile";

export function DownloadCv() {
  return (
    <span className="cv-downloads">
      <a className="download-link" href={profile.resumeHref} download="Bogdan-Tsechoev-CV.pdf">
        ↓ Download CV <span>PDF</span>
      </a>
      <a
        className="download-link"
        href={profile.resumeMarkdownHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open Markdown CV in a new tab"
      >
        Markdown
      </a>
    </span>
  );
}

export function CvCommand() {
  return (
    <>
      <h2>CV</h2>
      <DownloadCv />
    </>
  );
}
