import type { Metadata } from "next";
import "./globals.css";
import FirecrawlAssistant from "@/components/firecrawl-assistant";

export const metadata: Metadata = {
  title: "MYRAVEN — Money moves. Intelligence connects.",
  description:
    "A global intelligent payments and financial orchestration platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <FirecrawlAssistant />
      </body>
    </html>
  );
}
