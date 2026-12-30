import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ScrollToTopButton from "./components/ScrollToTopButton";
import ChristmasTheme from "./components/ChristmasTheme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tuwinh.com"),
  verification: { google: "lSyYne4lJJJQm74h-xXa2hQa1qHp1WPYxTqEshaxDwo" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  title: "Tuwin Herath | Professional Squash Athlete & WSF Level 1 Coach",
  description: "Official portfolio of Tuwin Herath, world-ranked squash player (PSA No. 316) representing Sri Lanka. High performance athlete, WSF coach, and Deshabandu award recipient.",
  keywords: [
    "Tuwin Herath",
    "Tuwin Herath",
    "Squash",
    "Professional Squash Athlete",
    "PSA World Tour",
    "Sri Lanka Squash",
    "WSF Level 1 Coach",
    "Squash Coach Shanghai",
    "Deshabandu Award",
    "Sports Management"
  ],
  authors: [{ name: "Tuwin Herath" }],
  creator: "Tuwin Herath",
  openGraph: {
    title: "Tuwin Herath | Professional Squash Athlete & WSF Level 1 Coach",
    description: "Official portfolio of Tuwin Herath, world-ranked squash player representing Sri Lanka. High performance athlete and certified WSF Coach.",
    url: "https://tuwinh.com",
    siteName: "Tuwin Herath Portfolio",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tuwin Herath | Professional Squash Athlete & WSF Level 1 Coach",
    description: "Official portfolio of Tuwin Herath, world-ranked squash player representing Sri Lanka.",
  },
  robots: {
    index: true,
    follow: true,
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <ScrollToTopButton />
        <ChristmasTheme />
      </body>
    </html>
  );
}
