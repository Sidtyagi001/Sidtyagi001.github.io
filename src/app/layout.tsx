import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sidtyagi001.github.io"),
  title: "Siddharth Tyagi — The AI Operations Builder | 3D Portfolio",
  description:
    "Interactive 3D portfolio of Siddharth Tyagi (Sidtyagi001), Data Annotation Engineer & Team Lead. Styled like a computer vision labeling studio with live GitHub repository sync.",
  keywords: [
    "Siddharth Tyagi",
    "Sidtyagi001",
    "The AI Operations Builder",
    "Data Annotation Engineer",
    "Team Lead",
    "Computer Vision",
    "YOLO Auto-Annotation",
    "LabelMe",
    "3D Portfolio",
  ],
  authors: [{ name: "Siddharth Tyagi", url: "https://github.com/Sidtyagi001" }],
  openGraph: {
    title: "Siddharth Tyagi — The AI Operations Builder",
    description:
      "Data Annotation Engineer & Team Lead. Explore live GitHub repositories in a 3D computer vision labeling workspace.",
    url: "https://sidtyagi001.github.io",
    type: "website",
    locale: "en_US",
    siteName: "The AI Operations Builder",
  },
  twitter: {
    card: "summary_large_image",
    title: "Siddharth Tyagi — The AI Operations Builder",
    description:
      "Data Annotation Engineer & Team Lead. Interactive 3D portfolio with live GitHub sync.",
  },
  alternates: {
    canonical: "https://sidtyagi001.github.io",
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/favicon.svg?v=2", type: "image/svg+xml" },
    ],
    shortcut: "/favicon-32x32.png?v=2",
    apple: "/apple-touch-icon.png?v=2",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full bg-[#05070a] text-[#e6f2f0] selection:bg-[#39ff14]/25 selection:text-[#e6f2f0]">
        {children}
      </body>
    </html>
  );
}
