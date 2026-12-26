import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

/* These public stylesheets are also loaded by the generated iframe. */
/* eslint-disable @next/next/no-css-tags */

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Generative UI",
  description: "Generate interactive interfaces from a prompt.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="stylesheet" href="/theme.css" />
        <link rel="stylesheet" href="/generated-content.css" />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
