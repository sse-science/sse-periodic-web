import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { TopNav } from "@/components/TopNav";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090d14",
};

export const metadata: Metadata = {
  title: "SSE Science — Interactive Periodic Table, Quantum Lab & Mnemonics",
  description:
    "Explore all 118 elements with animated Bohr models, interactive subshell orbital filling, quantum numbers (n, l, ml, ms), discovery locations, Hinglish/English mnemonics, and random quizzes.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <TopNav />
            <main className="mx-auto w-full max-w-[1620px] flex-1 px-3 py-5 sm:px-5">
              {children}
            </main>
            <footer className="border-t border-slate-800/70 py-5 text-center text-xs text-slate-500">
              SSE Science · Interactive Periodic Table, Quantum Numbers &amp; Mnemonics · Powered by SSE Accounts
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
