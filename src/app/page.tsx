import { type Metadata } from "next";
import { LandingPage } from "./_components/landing-page";

const TITLE = "EthioClaw: an assistant that checks with you first";
const DESCRIPTION =
  "A personal assistant that works across your apps, keeps a daily brief, and asks before it sends, changes or deletes anything.";

// Changes on every deploy so social crawlers fetch a fresh image.
const IMAGE = `/api/og?cb=${process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "v5"}`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://ethioclaw.com",
    siteName: "EthioClaw",
    type: "website",
    locale: "en_US",
    images: [{ url: IMAGE, width: 1200, height: 630, alt: "EthioClaw" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    creator: "@ethioclaw",
    images: [IMAGE],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "EthioClaw",
  description: DESCRIPTION,
  applicationCategory: "Productivity",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  creator: {
    "@type": "Organization",
    name: "EthioClaw",
    url: "https://ethioclaw.com",
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <LandingPage />
    </>
  );
}
