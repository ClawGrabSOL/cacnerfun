"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import TradePanel from "@/components/TradePanel";
import BondingCurveChart from "@/components/BondingCurveChart";
import { Token, Trade, Comment } from "@/lib/types";
import { formatSol, formatNumber, getProgressPercent } from "@/lib/bondingCurve";
import { Twitter, Send, Globe, ArrowUpRight, ArrowDownLeft, Heart, Copy, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";

// Mock data — replace with on-chain fetch
const MOCK_TOKEN: Token = {
  mint: "AbCdEf123456789mock",
  name: "Pink Pepe",
  symbol: "PPEPE",
  description: "The pinkest Pepe on Solana. Fighting cancer one meme at a time. Every trade sends 0.5% to breast cancer research. We're all gonna make it. 🎀",
  image: "https://api.dicebear.com/7.x/shapes/svg?seed=pinkpepe&backgroundColor=ff69b4",
  creator: "7xKp9AbcDeFgHiJk",
  createdAt: Date.now() - 3600_000 * 2,
  tokensSold: 120_000_000,
  marketCapSol: 18.5,
  marketCapUsd: 2405,
  volume24h: 42.3,
  replies: 234,
  graduated: false,
  twitter: "https://twitter.com/pinkpepe",
  telegram: "https://t.me/pinkpepe",
};

const MOCK_TRADES: Trade[] = [
  { signature: "sig1", type: "buy", wallet: "7xKp...mN2q", tokenAmount: 500000, solAmount: 0.15, timestamp: Date.now() - 60_000, price: 0.0000003 },
  { signature: "sig2", type: "sell", wallet: "3nPq...xR8s", tokenAmount: 200000, solAmount: 0.058, timestamp: Date.now() - 300_000, price: 0.00000029 },
  { signature: "sig3", type: "buy", wallet: "9wBv...kL5t", tokenAmount: 1500000, solAmount: 0.44, timestamp: Date.now() - 900_000, price: 0.000000293 },
  { signature: "sig4", type: "buy", wallet: "2mRs...jK9q", tokenAmount: 750000, solAmount: 0.22, timestamp: Date.now() - 1800_000, price: 0.000000287 },
  { signature: "sig5", type: "sell", wallet: "5kLm...nO7p", tokenAmount: 300000, solAmount: 0.086, timestamp: Date.now() - 3600_000, price: 0.000000285 },
];

const MOCK_COMMENTS: Comment[] = [
  { id: "c1", wallet: "7xKp...mN2q", text: "This is the most based token on Solana 🎀 we fight cancer AND we moon??", timestamp: Date.now() - 600_000, likes: 24 },
  { id: "c2", wallet: "3nPq...xR8s", text: "My grandma survived breast cancer. Holding this forever. Never selling.", timestamp: Date.now() - 1200_000, likes: 89 },
  { id: "c3", wallet: "9wBv...kL5t", text: "LFG!! 80% bonding curve almost there 🚀🎀", timestamp: Date.now() - 3600_000, likes: 15 },
];

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

export default function TokenPage() {
  const params = useParams();
  const token = MOCK_TOKEN; // TODO: fetch by params.mint
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState(MOCK_COMMENTS);
  const [tab, setTab] = useState<"trades" | "comments">("trades");

  const progress = getProgressPercent(token.tokensSold);

  const copyMint = () => {
    navigator.clipboard.writeText(token.mint);
    toast.success("Copied!", { icon: "📋" });
  };

  const submitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setComments([
      {
        id: Date.now().toString(),
        wallet: "You",
        text: comment,
        timestamp: Date.now(),
        likes: 0,
      },
      ...comments,
    ]);
    setComment("");
    toast.success("Comment posted!", { icon: "🎀" });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Token info + trades */}
        <div className="lg:col-span-2 space-y-5">
          {/* Token header */}
          <div className="bg-white rounded-2xl p-5 border border-pink-100">
            <div className="flex items-start gap-4">
              <img
                src={token.image}
                alt={token.name}
                className="w-20 h-20 rounded-2xl border-2 border-pink-200 object-cover"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-pink-900">{token.name}</h1>
                  <span className="bg-pink-500 text-white text-sm font-bold px-3 py-0.5 rounded-full">
                    ${token.symbol}
                  </span>
                  {token.graduated && (
                    <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">
                      🎓 Graduated
                    </span>
                  )}
                </div>
                <p className="text-pink-400 text-sm mt-1 leading-relaxed">
                  {token.description}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <button
                    onClick={copyMint}
                    className="flex items-center gap-1 text-xs text-pink-400 hover:text-pink-600 font-mono"
                  >
                    <Copy size={11} />
                    {token.mint.slice(0, 8)}...{token.mint.slice(-6)}
                  </button>
                  {token.twitter && (
                    <a href={token.twitter} target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:text-pink-600">
                      <Twitter size={16} />
                    </a>
                  )}
                  {token.telegram && (
                    <a href={token.telegram} target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:text-pink-600">
                      <Send size={16} />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {[
                { label: "Market Cap", value: `${token.marketCapSol.toFixed(2)} SOL` },
                { label: "24h Volume", value: `${token.volume24h.toFixed(1)} SOL` },
                { label: "Tokens Sold", value: formatNumber(token.tokensSold) },
                { label: "Replies", value: formatNumber(token.replies) },
              ].map((stat) => (
                <div key={stat.label} className="bg-pink-50 rounded-xl p-3 text-center">
                  <div className="text-xs text-pink-400 font-medium">{stat.label}</div>
                  <div className="text-base font-black text-pink-800 mt-0.5">{stat.value}</div>
                </div>
              ))}
            </div>

            {/* Progress */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-pink-400 mb-1.5">
                <span>Bonding curve progress</span>
                <span className="font-bold text-pink-600">{progress.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-pink-100 rounded-full h-3">
                <div className="progress-bar h-3" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-pink-400 mt-1">
                Graduates to Raydium at <strong>85 SOL</strong> market cap
              </p>
            </div>
          </div>

          {/* Bonding curve chart */}
          <BondingCurveChart tokensSold={token.tokensSold} />

          {/* Trades / Comments tabs */}
          <div className="bg-white rounded-2xl border border-pink-100 overflow-hidden">
            <div className="flex border-b border-pink-100">
              {["trades", "comments"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t as any)}
                  className={`flex-1 py-3 text-sm font-bold transition-all ${
                    tab === t
                      ? "text-pink-600 border-b-2 border-pink-500"
                      : "text-pink-300 hover:text-pink-500"
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {tab === "trades" && (
              <div className="divide-y divide-pink-50">
                {MOCK_TRADES.map((trade) => (
                  <div
                    key={trade.signature}
                    className="flex items-center justify-between px-4 py-3 hover:bg-pink-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          trade.type === "buy"
                            ? "bg-green-100 text-green-600"
                            : "bg-red-100 text-red-500"
                        }`}
                      >
                        {trade.type === "buy" ? (
                          <ArrowUpRight size={14} />
                        ) : (
                          <ArrowDownLeft size={14} />
                        )}
                      </div>
                      <div>
                        <span className="text-xs font-mono text-pink-400">
                          {trade.wallet}
                        </span>
                        <div className="text-xs text-pink-300">
                          {timeAgo(trade.timestamp)} ago
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-pink-800">
                        {formatNumber(trade.tokenAmount)} tokens
                      </div>
                      <div className="text-xs text-pink-400">
                        {trade.solAmount.toFixed(4)} SOL
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "comments" && (
              <div className="p-4 space-y-4">
                {/* Post comment */}
                <form onSubmit={submitComment} className="flex gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Say something... 🎀"
                    className="flex-1 bg-pink-50 border border-pink-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-pink-400"
                  />
                  <button
                    type="submit"
                    className="bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors"
                  >
                    Post
                  </button>
                </form>

                {comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-pink-200 flex items-center justify-center text-xs font-bold text-pink-600 shrink-0">
                      {c.wallet.slice(0, 2)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-pink-400">
                          {c.wallet}
                        </span>
                        <span className="text-xs text-pink-300">
                          {timeAgo(c.timestamp)} ago
                        </span>
                      </div>
                      <p className="text-sm text-pink-800 mt-0.5">{c.text}</p>
                      <button className="flex items-center gap-1 text-xs text-pink-300 hover:text-pink-500 mt-1 transition-colors">
                        <Heart size={11} />
                        {c.likes}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Trade panel */}
        <div className="space-y-4">
          <TradePanel token={token} />

          {/* Charity info */}
          <div className="bg-pink-50 rounded-2xl p-4 border border-pink-100">
            <div className="flex items-center gap-2 mb-2">
              <Heart size={16} className="text-pink-500" />
              <span className="text-sm font-bold text-pink-700">Charity Impact</span>
            </div>
            <p className="text-xs text-pink-500 leading-relaxed">
              Every trade on this token contributes <strong>0.5%</strong> to the{" "}
              <strong>Breast Cancer Research Foundation</strong>. Your trading funds life-saving research.
            </p>
            <a
              href="https://www.bcrf.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-pink-500 hover:text-pink-700 font-bold mt-2"
            >
              Learn about BCRF <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
