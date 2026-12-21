import type { Metadata } from "next";
import { TLE_CHILL_CONFIG } from "@/lib/tleAndChill/config";
import { BadgeGenerator } from "./components/BadgeGenerator";

export const metadata: Metadata = {
  title: {
    absolute: TLE_CHILL_CONFIG.pageTitle,
  },
  description:
    "Put a face to your Codeforces handle. Create and download your personal TLE & Chill Winter 2026 participant badge and story card.",
  openGraph: {
    title: TLE_CHILL_CONFIG.pageTitle,
    description:
      "Create and share your TLE & Chill Winter 2026 participant badge. All photos stay on your device.",
    url: `${TLE_CHILL_CONFIG.siteUrl}${TLE_CHILL_CONFIG.routePath}`,
    type: "website",
  },
};

export default function TleAndChillBadgePage() {
  return <BadgeGenerator />;
}
