import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Personal Museum",
  description: "A home for the objects you keep and the stories they hold.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#f7f4eb] text-[#25392f]">{children}</body>
    </html>
  );
}
