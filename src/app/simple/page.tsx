import { ProfileRedirect } from "../../components/profile-redirect";
import { siteMetadata } from "../../lib/site-metadata";

export const metadata = {
  ...siteMetadata("Profile | Bogdan Tsechoev", "/profile/"),
  robots: { index: false, follow: true },
};

export default function LegacyRedirectPage() {
  return <ProfileRedirect href="/profile/" label="Profile" />;
}
