import { ClerkProvider } from "@clerk/nextjs";
import { visualPreviewOnly } from "@/lib/preview-only";
import { VisualPreviewProvider } from "@/components/VisualPreviewProvider";
import type { Metadata } from "next";
// Self-host the exact prior Latin font families/weights via npm. Builds no
// longer depend on the Google Fonts loader or network access to Google.
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/montserrat/latin-500.css";
import "@fontsource/montserrat/latin-600.css";
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "CereBro — Your AI Study Companion",
  description: "AI-powered personalized study companion. Upload documents, explore subjects, and build deep understanding with adaptive learning paths.",
};

import { ThemeProvider } from '@/components/ThemeProvider';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const preview = visualPreviewOnly();
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-background text-foreground">
        {preview ? (
          <VisualPreviewProvider enabled={true}><ThemeProvider>{children}</ThemeProvider></VisualPreviewProvider>
        ) : (
          <ClerkProvider><ThemeProvider>{children}</ThemeProvider></ClerkProvider>
        )}
      </body>
    </html>
  );
}