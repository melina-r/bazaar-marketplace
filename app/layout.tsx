import type { Metadata } from "next";

import MuiProviders from "./mui-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bazaar Backoffice",
  description: "Panel de administración — Bazaar",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-full flex flex-col antialiased">
        <MuiProviders>{children}</MuiProviders>
      </body>
    </html>
  );
}
