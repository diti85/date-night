import type { Metadata, Viewport } from "next";
import { Gloock, Onest } from "next/font/google";
import "./globals.css";

const gloock = Gloock({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-gloock",
});

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
});

export const metadata: Metadata = {
  title: { default: "Date Night", template: "%s · Date Night" },
  description: "A private place for two to keep their favorite spots and let AI settle what to eat tonight.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Date Night", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#45101d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${gloock.variable} ${onest.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
