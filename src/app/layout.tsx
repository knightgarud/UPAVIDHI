import type { Metadata } from "next";
import Providers from "@/components/providers";
import AppShell from "@/components/layout/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "UPAVIDHI | Personal Growth System",
  description:
    "Your personal space for tracking sleep, reading progress, and personal growth with UPAVIDHI AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}