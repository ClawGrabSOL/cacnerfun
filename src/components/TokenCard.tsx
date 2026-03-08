"use client";

import Link from "next/link";
import { Token } from "@/lib/types";
import { getProgressPercent, formatNumber } from "@/lib/bondingCurve";
import { TrendingUp, MessageCircle, Zap } from "lucide-react";

interface Props {
  token: Token;
}

export default function TokenCard({ token }: Props) {
  const progress = getProgressPercent(token.tokensSold);
  const timeAgo = getTimeAgo(token.createdAt);

  return (
    <Link href={`/token/${token.mint}`}>
      <div className="token-card bg-white rounded-2xl p-4 cursor-pointer">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="relative">
            <img
              src={token.image || "/placeholder-token.png"}
              alt={token.name}
              className="w-14 h-14 rounded-xl object-cover border-2 border-pink-200"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  `https://api.dicebear.com/7.x/shapes/svg?seed=${token.mint}&backgroundColor=ff69b4`;
              }}
            />
            {token.graduated && (
              <div className="absolute -top-1 -right-1 bg-pink-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                🎓
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-pink-900 truncate">
                {token.name}
              </span>
              <span className="text-xs bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full font-mono font-bold">
                ${token.symbol}
              </span>
            </div>
            <p className="text-xs text-pink-400 mt-0.5 font-mono truncate">
              {token.creator.slice(0, 4)}...{token.creator.slice(-4)} · {timeAgo}
            </p>
            <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
              {token.description}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="bg-pink-50 rounded-lg p-2">
            <div className="text-xs text-pink-400 font-medium">Market Cap</div>
            <div className="text-sm font-bold text-pink-700">
              {token.marketCapUsd >= 1000
                ? `$${(token.marketCapUsd / 1000).toFixed(1)}K`
                : `$${token.marketCapUsd.toFixed(0)}`}
            </div>
          </div>
          <div className="bg-pink-50 rounded-lg p-2">
            <div className="flex items-center justify-center gap-1 text-xs text-pink-400 font-medium">
              <TrendingUp size={10} />
              24h Vol
            </div>
            <div className="text-sm font-bold text-pink-700">
              {token.volume24h.toFixed(1)} SOL
            </div>
          </div>
          <div className="bg-pink-50 rounded-lg p-2">
            <div className="flex items-center justify-center gap-1 text-xs text-pink-400 font-medium">
              <MessageCircle size={10} />
              Replies
            </div>
            <div className="text-sm font-bold text-pink-700">
              {formatNumber(token.replies)}
            </div>
          </div>
        </div>

        {/* Bonding curve progress */}
        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-pink-400 font-medium flex items-center gap-1">
              <Zap size={10} />
              Bonding curve
            </span>
            <span className="text-xs font-bold text-pink-600">
              {progress.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-pink-100 rounded-full h-2">
            <div
              className="progress-bar h-2"
              style={{ width: `${progress}%` }}
            />
          </div>
          {progress >= 80 && (
            <p className="text-xs text-pink-500 mt-1 font-medium animate-pulse">
              🚀 Almost graduating to Raydium!
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
