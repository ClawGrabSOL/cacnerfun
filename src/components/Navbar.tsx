"use client";

import Link from "next/link";
import Image from "next/image";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Heart, TrendingUp, Plus, Home } from "lucide-react";

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <Image src="/logo.png" alt="cancerfun" width={36} height={36} className="rounded-lg" />
            <div className="text-2xl font-black tracking-tight">
              <span className="text-pink-500">cancer</span>
              <span className="text-pink-800">fun</span>
            </div>
          </Link>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-sm font-medium text-pink-700 hover:text-pink-500 transition-colors"
            >
              <Home size={16} />
              Home
            </Link>
            <Link
              href="/trending"
              className="flex items-center gap-1.5 text-sm font-medium text-pink-700 hover:text-pink-500 transition-colors"
            >
              <TrendingUp size={16} />
              Trending
            </Link>
            <Link
              href="/charity"
              className="flex items-center gap-1.5 text-sm font-medium text-pink-700 hover:text-pink-500 transition-colors"
            >
              <Heart size={16} />
              Donations
            </Link>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <Link
              href="/create"
              className="flex items-center gap-1.5 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-full text-sm font-bold transition-all pink-glow hover:scale-105"
            >
              <Plus size={16} />
              Launch Token
            </Link>
            <WalletMultiButton
              style={{
                backgroundColor: "#db2777",
                borderRadius: "9999px",
                height: "38px",
                fontSize: "13px",
                fontWeight: "700",
              }}
            />
          </div>
        </div>
      </div>

      {/* Charity ticker */}
      <div className="bg-pink-500 text-white text-xs py-1 px-4 text-center font-medium">
        🎀 0.5% of every launch is automatically donated to breast cancer research &nbsp;|&nbsp;
        <a
          href="https://www.bcrf.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-pink-200"
        >
          Learn More
        </a>
      </div>
    </nav>
  );
}
