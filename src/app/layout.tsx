import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const displayFont = localFont({src: "./fonts/lilita-one.woff2", display: "swap", variable: "--museum-display"});
const textFont = localFont({src: "./fonts/nunito.woff2", weight: "400 800", display: "swap", variable: "--museum-rounded"});

export const metadata: Metadata = {
  title: "Personal Museum",
  description: "A home for the objects you keep and the stories they hold.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${displayFont.variable} ${textFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
