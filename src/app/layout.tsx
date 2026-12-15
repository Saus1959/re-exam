import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/i18n/client";
import { getDict } from "@/i18n/server";
import { SITE } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-jetbrains" });

// Runs before first paint, so the page never flashes the wrong theme.
const THEME_SCRIPT = `try{var s=localStorage.getItem("theme");if(s==="dark"||(!s&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export const metadata: Metadata = {
  title: SITE.name,
  description: SITE.description,
};

async function RequestShell({ children }: { children: ReactNode }) {
  const { locale, t } = await getDict();
  return (
    <I18nProvider locale={locale} t={t}>
      <HtmlLang locale={locale} />
      {children}
    </I18nProvider>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="az" suppressHydrationWarning className={`${inter.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <Suspense
          fallback={
            <div className="grid min-h-screen place-items-center">
              <div className="size-10 animate-spin rounded-full border-4 border-zinc-200 border-t-brand" />
            </div>
          }
        >
          <RequestShell>{children}</RequestShell>
        </Suspense>
      </body>
    </html>
  );
}
