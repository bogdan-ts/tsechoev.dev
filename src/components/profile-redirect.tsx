import Link from "next/link";

export function ProfileRedirect({
  href,
  label,
}: {
  href: "/profile/" | "/profile/atlas/";
  label: "Profile" | "Atlas";
}) {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.location.replace(${JSON.stringify(href)} + window.location.search + window.location.hash);`,
        }}
      />
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${href}`} />
      </noscript>
      <p>
        This page has moved to <Link href={href}>{label}</Link>.
      </p>
    </>
  );
}
