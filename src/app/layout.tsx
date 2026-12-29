import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers";

export const metadata: Metadata = {
  title: "LendLoop",
  description: "Borrow and lend tools with your neighbors.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white font-sans text-[#121317] antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
