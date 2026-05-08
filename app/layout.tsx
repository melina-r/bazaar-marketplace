import type { Metadata } from "next";

import { AuthProvider } from "./lib/auth/auth-provider";
import { FirebaseAuthGate } from "./lib/auth/FirebaseAuthGate";
import { AppQueryProvider } from "./lib/query/query-provider";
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
  const authMode = (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE ?? "mock").trim();

  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-full flex flex-col antialiased">
        <MuiProviders>
          <AppQueryProvider>
            {authMode === "firebase" ? (
              <AuthProvider>
                <FirebaseAuthGate>{children}</FirebaseAuthGate>
              </AuthProvider>
            ) : (
              children
            )}
          </AppQueryProvider>
        </MuiProviders>
      </body>
    </html>
  );
}
