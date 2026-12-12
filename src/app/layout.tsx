import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { Analytics } from "@vercel/analytics/next";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#CF1830",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://custom-portfolio-drab.vercel.app"
  ),
  title: {
    default: "Aakash (@Vorpalv2) — Full-Stack, AI & Embedded Systems Engineer",
    template: "%s | Aakash (@Vorpalv2)",
  },
  description:
    "Personal engineering portfolio of Aakash (@Vorpalv2) — Full-Stack, AI & Embedded Systems Engineer from New Delhi building Next.js apps, autonomous AI agents, Expo mobile apps, and custom ESP32/Raspberry Pi driving simulators.",
  applicationName: "Aakash Portfolio",
  authors: [{ name: "Aakash (@Vorpalv2)", url: "https://github.com/Vorpalv2" }],
  creator: "Aakash (@Vorpalv2)",
  publisher: "Aakash (@Vorpalv2)",
  keywords: [
    "Aakash",
    "Vorpalv2",
    "Full-Stack Engineer",
    "AI Engineer",
    "Embedded Systems Engineer",
    "Next.js",
    "Vercel AI SDK",
    "Expo",
    "ESP32",
    "Raspberry Pi",
    "Driving Training Simulator",
    "New Delhi",
  ],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Aakash (@Vorpalv2) — Full-Stack, AI & Embedded Systems Engineer",
    description:
      "I engineer software & hardware for people who care as much as I do — Next.js architectures, autonomous AI agents, Expo apps, and custom embedded simulators.",
    siteName: "Aakash (@Vorpalv2)",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/images/og-cover.png",
        width: 1200,
        height: 630,
        alt: "Aakash (@Vorpalv2) — Full-Stack, AI & Embedded Systems Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Aakash (@Vorpalv2) — Full-Stack, AI & Embedded Systems Engineer",
    description:
      "Full-Stack, AI & Embedded Systems Engineer building Next.js apps, autonomous agents, Expo mobile apps, and custom hardware simulators.",
    images: ["/images/og-cover.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${newsreader.variable} ${jetbrains.variable}`}
    >
      <body className="bg-canvas text-crimson antialiased selection:bg-crimson selection:text-white">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
        <Analytics />
      </body>
    </html>
  );
}
