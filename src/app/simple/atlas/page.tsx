import { ProfileRedirect } from "../../../components/profile-redirect";
import { siteMetadata } from "../../../lib/site-metadata";

export const metadata = {
  ...siteMetadata("Atlas | Bogdan Tsechoev", "/profile/atlas/"),
  robots: { index: false, follow: true },
};

export default function LegacyRedirectPage() {
  return <ProfileRedirect href="/profile/atlas/" label="Atlas" />;
}
