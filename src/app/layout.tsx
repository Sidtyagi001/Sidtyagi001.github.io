import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sidtyagi001.github.io"),
  title: "Siddharth Tyagi — The Annotation Studio | 3D Portfolio",
  description:
    "Data Annotation Engineer & Team Lead focused on computer vision dataset pipelines, quality review, and automated labeling workflows. Live-synced 3D GitHub portfolio.",
  keywords: [
    "Siddharth Tyagi",
    "Sidtyagi001",
    "Data Annotation Engineer",
    "Computer Vision",
    "YOLO",
    "LabelMe",
    "3D Portfolio",
  ],
  authors: [{ name: "Siddharth Tyagi", url: "https://github.com/Sidtyagi001" }],
  openGraph: {
    title: "Siddharth Tyagi — The Annotation Studio | 3D Portfolio",
    description:
      "Interactive 3D computer vision annotation-styled portfolio with real-time GitHub repository sync.",
    url: "https://sidtyagi001.github.io",
    siteName: "The Annotation Studio",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Siddharth Tyagi — The Annotation Studio | 3D Portfolio",
    description:
      "Interactive 3D computer vision annotation-styled portfolio with real-time GitHub repository sync.",
  },
  alternates: {
    canonical: "https://sidtyagi001.github.io",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070a",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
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
      <body className="font-display antialiased">{children}</body>
    </html>
  );
}
