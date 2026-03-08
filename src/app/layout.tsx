import type { Metadata } from "next";
import "./globals.css";
import { SolanaWalletProvider } from "@/components/WalletProvider";
import Navbar from "@/components/Navbar";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "cancerfun 🎀 — Launch meme coins for a cause",
  description:
    "The first meme coin launchpad where every launch fights breast cancer. 0.02 SOL of every token launch is donated to breast cancer research.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "64x64" },
    ],
    apple: { url: "/logo.png", sizes: "180x180" },
    shortcut: "/favicon.ico",
  },
  openGraph: {
    title: "cancerfun 🎀",
    description: "Launch meme coins. Fight breast cancer.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SolanaWalletProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Toaster position="bottom-right" />
          <footer className="bg-white border-t border-pink-100 py-8 mt-16">
            <div className="max-w-7xl mx-auto px-4 text-center">
              <div className="text-2xl font-black text-pink-500 mb-2">
                cancerfun 🎀
              </div>
              <p className="text-sm text-pink-400 max-w-md mx-auto">
                Every meme coin launched here donates 0.5% to the{" "}
                <a
                  href="https://www.bcrf.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-pink-600"
                >
                  Breast Cancer Research Foundation
                </a>
                . Trade tokens, fund research, save lives.
              </p>
              <div className="flex justify-center gap-6 mt-4 text-xs text-pink-300">
                <a href="/charity" className="hover:text-pink-500">Donations</a>
                <a href="/create" className="hover:text-pink-500">Launch Token</a>
                <a href="https://twitter.com/cancerfun" target="_blank" className="hover:text-pink-500">Twitter</a>
                <a href="https://t.me/cancerfun" target="_blank" className="hover:text-pink-500">Telegram</a>
              </div>
              <p className="text-xs text-pink-200 mt-4">
                © 2025 cancerfun. Built on Solana.
              </p>
            </div>
          </footer>
        </SolanaWalletProvider>
      </body>
    </html>
  );
}
