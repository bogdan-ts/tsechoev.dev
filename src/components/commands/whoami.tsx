import type { CommandActionProps } from "../command-list";
import { AboutCommand } from "./about";
import { ExperienceCommand } from "./experience";
import { SkillsCommand } from "./skills";
import { OpenSourceCommand } from "./opensource";
import { EducationCommand } from "./education";
import { ContactDetails } from "../contact-details";
import { ContactCommand } from "./contact";
import { CvCommand, DownloadCv } from "./cv";

export function WhoamiCommand({
  contactAtTop = false,
}: CommandActionProps & { contactAtTop?: boolean }) {
  return (
    <div className="full-profile">
      {contactAtTop && (
        <nav className="profile-shortcuts" aria-label="On this page">
          <DownloadCv />
          <a href="#experience">Experience</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
        </nav>
      )}
      <section aria-label="About">
        <AboutCommand audioIntro={contactAtTop} />
      </section>
      {contactAtTop && (
        <section id="contact" className="profile-contact" aria-label="Contact">
          <ContactDetails />
        </section>
      )}
      <section id={contactAtTop ? "experience" : undefined} aria-label="Experience">
        <ExperienceCommand />
      </section>
      <section id={contactAtTop ? "skills" : undefined} aria-label="Skills">
        <SkillsCommand />
      </section>
      <section aria-label="Open source">
        <OpenSourceCommand />
      </section>
      <section aria-label="Education">
        <EducationCommand />
      </section>
      {!contactAtTop && (
        <section aria-label="Contact">
          <ContactCommand />
        </section>
      )}
      <section aria-label="CV">
        <CvCommand />
      </section>
    </div>
  );
}
