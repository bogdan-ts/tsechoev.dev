import { SiteHeader } from "../../components/site-header";
import { PaperboatExperience } from "../../components/paperboat/experience";
import { siteMetadata } from "../../lib/site-metadata";
export const metadata = {
  ...siteMetadata("Paperboat | An endless little stream", "/paperboat/"),
  description:
    "Launch a paper boat into an endless procedural stream. A quiet Three.js toy with winding water, little waterfalls and a slowly orbiting camera.",
};
export default function PaperboatPage() {
  return (
    <div className="site-shell">
      <SiteHeader version="paperboat" />
      <PaperboatExperience />
    </div>
  );
}
