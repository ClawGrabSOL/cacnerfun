"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import TokenCard from "@/components/TokenCard";
import { Token } from "@/lib/types";
import { Search, Flame, Clock, TrendingUp, Sparkles, Heart, RefreshCw } from "lucide-react";

type SortOption = "marketcap" | "newest" | "trending";

export default function Home() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("marketcap");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalLaunched: 0,
    totalDonatedSol: 0,
    totalDonatedUsd: 0,
  });

  const fetchTokens = useCallback(async () => {
    try {
      const res = await fetch("/api/tokens", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTokens(data);
      }
    } catch {}
    setLoading(false);
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (res.ok) setStats(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    fetchTokens();
    fetchStats();
    // Auto-refresh every 15 seconds
    const interval = setInterval(() => {
      fetchTokens();
      fetchStats();
    }, 15_000);
    return () => clearInterval(interval);
  }, [fetchTokens, fetchStats]);

  const filtered = tokens
    .filter(
      (t) =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.symbol.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sort === "newest") return b.createdAt - a.createdAt;
      if (sort === "trending") return b.volume24h - a.volume24h;
      return (b.marketCapUsd ?? 0) - (a.marketCapUsd ?? 0);
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 bg-pink-100 text-pink-600 px-4 py-1.5 rounded-full text-sm font-bold mb-4">
          <Sparkles size={14} />
          The world&apos;s first charity meme launchpad
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-pink-900 mb-3">
          Launch memes.{" "}
          <span className="text-pink-500">Fight cancer.</span>
        </h1>
        <p className="text-pink-500 text-lg max-w-xl mx-auto">
          Every token launched on cancerfun automatically donates{" "}
          <strong>0.02 SOL</strong> to breast cancer research. No rug pulls.
          Just vibes and ribbons. 🎀
        </p>

        {/* Stats */}
        <div className="flex justify-center gap-8 mt-6 flex-wrap">
          <div className="text-center">
            <div className="text-2xl font-black text-pink-600">
              {stats.totalDonatedSol.toFixed(2)} SOL
            </div>
            <div className="text-xs text-pink-400 flex items-center justify-center gap-1">
              <Heart size={11} />
              Donated to research
              {stats.totalDonatedUsd > 0 && (
                <span className="text-pink-300">
                  (≈${stats.totalDonatedUsd.toFixed(0)})
                </span>
              )}
            </div>
          </div>
          <div className="w-px bg-pink-200 hidden sm:block" />
          <div className="text-center">
            <div className="text-2xl font-black text-pink-600">
              {stats.totalLaunched.toLocaleString()}
            </div>
            <div className="text-xs text-pink-400">Tokens launched</div>
          </div>
          <div className="w-px bg-pink-200 hidden sm:block" />
          <div className="text-center">
            <div className="text-2xl font-black text-pink-600">0.02 SOL</div>
            <div className="text-xs text-pink-400">Donated per launch</div>
          </div>
        </div>

        <Link
          href="/create"
          className="inline-flex items-center gap-2 mt-6 bg-pink-500 hover:bg-pink-600 text-white px-8 py-4 rounded-full font-black text-lg transition-all pink-glow-lg hover:scale-105"
        >
          🎀 Launch a Token
        </Link>
      </div>

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-300"
          />
          <input
            type="text"
            placeholder="Search tokens..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-pink-200 rounded-xl text-sm text-pink-900 placeholder-pink-300 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
          />
        </div>
        <div className="flex gap-2">
          {(["marketcap", "trending", "newest"] as SortOption[]).map((opt) => (
            <button
              key={opt}
              onClick={() => setSort(opt)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                sort === opt
                  ? "bg-pink-500 text-white"
                  : "bg-white border border-pink-200 text-pink-500 hover:border-pink-400"
              }`}
            >
              {opt === "trending" && <Flame size={14} />}
              {opt === "newest" && <Clock size={14} />}
              {opt === "marketcap" && <TrendingUp size={14} />}
              {opt === "marketcap" ? "Market Cap" : opt.charAt(0).toUpperCase() + opt.slice(1)}
            </button>
          ))}
          <button
            onClick={() => { fetchTokens(); fetchStats(); }}
            className="p-2.5 bg-white border border-pink-200 rounded-xl text-pink-400 hover:text-pink-600 hover:border-pink-400 transition-all"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Token grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-pink-100 animate-pulse h-52" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24 text-pink-300">
          <div className="text-6xl mb-4">🎀</div>
          <p className="text-xl font-black text-pink-400">No tokens yet</p>
          <p className="text-sm text-pink-300 mt-2">Be the first to launch one!</p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 mt-5 bg-pink-500 hover:bg-pink-600 text-white px-6 py-3 rounded-full font-bold transition-all"
          >
            🎀 Launch First Token
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((token) => (
            <TokenCard key={token.mint} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
