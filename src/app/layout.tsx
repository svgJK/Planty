import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { AppShell } from "@/components/shell/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Planty", template: "%s | Planty" },
  description: "Plant care that pays attention to your plant, your home and the weather.",
};
export const viewport: Viewport = { themeColor: "#1f5a3a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the CSP nonce needs a fresh render per request
  return (
    <html lang="en">
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
