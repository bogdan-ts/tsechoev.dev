import { SiteHeader } from "../../components/site-header";
import { siteMetadata } from "../../lib/site-metadata";
import { GardenScene } from "./garden";
export const metadata = {
  ...siteMetadata(
    "Rain Garden | A tiny water garden",
    "/rain-garden/",
    "Carve a stream, move stones and float a leaf through a miniature garden in the rain.",
  ),
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="site-shell">
      <SiteHeader version="rain-garden" />
      <GardenScene />
    </div>
  );
}
