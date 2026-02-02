import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Triage Recovery Hub",
  description: "AI-powered ticket triage and recovery system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
