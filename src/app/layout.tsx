import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthGate } from "@/components/auth-gate";
import { ErrorBoundary } from "@/components/error-boundary";
import { PwaRegister } from "@/components/pwa-register";
import { SplashScreenLinks } from "@/components/splash-screen-links";
import { AuthProvider } from "@/context/AuthContext";
import { copy } from "@/lib/copy";
import { SHELL_THEME_SCRIPT } from "@/lib/shell-theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz", "SOFT"],
});

export const metadata: Metadata = {
  title: copy.meta.appTitle,
  description: copy.meta.appDescription,
  applicationName: copy.brand.name,
  appleWebApp: {
    capable: true,
    title: copy.brand.name,
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4efe7",
  colorScheme: "light dark",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fi"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable}`}
    >
      <head>
        <script id="libris-shell-theme" dangerouslySetInnerHTML={{ __html: SHELL_THEME_SCRIPT }} />
        <SplashScreenLinks />
      </head>
      <body>
        <PwaRegister />
        <ErrorBoundary>
          <AuthProvider>
            <AuthGate>{children}</AuthGate>
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
