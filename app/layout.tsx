import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { themeBootScript } from "@/lib/settings";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

const title = "Qraft: styled QR codes that never expire";
const description =
  "Make QR codes for links, text and WiFi with your colours and logo. Free, offline, nothing uploaded.";

export const metadata: Metadata = {
  metadataBase: new URL("https://qraft.pambudi.dev"),
  title,
  description,
  applicationName: "Qraft",
  openGraph: {
    type: "website",
    siteName: "Qraft",
    title,
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
