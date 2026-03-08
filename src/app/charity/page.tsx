"use client";

import { useEffect, useState } from "react";
import { Heart, TrendingUp, Users, DollarSign, ExternalLink } from "lucide-react";

export default function CharityPage() {
  const [stats, setStats] = useState({
    totalLaunched: 0,
    totalDonatedSol: 0,
    totalDonatedUsd: 0,
    donationPerLaunchSol: 0.02,
    solPrice: 130,
  });
  const [tokens, setTokens] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/stats").then(r => r.json()).then(setStats).catch(() => {});
    fetch("/api/tokens").then(r => r.json()).then(setTokens).catch(() => {});
  }, []);

  const totalSol = stats.totalDonatedSol;
  const totalUSD = stats.totalDonatedUsd;
  const totalDonations = stats.totalLaunched;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-pink-100 rounded-full mb-4">
          <Heart className="text-pink-500" size={32} />
        </div>
        <h1 className="text-4xl font-black text-pink-900">Donation Tracker 🎀</h1>
        <p className="text-pink-500 mt-2 max-w-lg mx-auto">
          Every swap on cancerfun sends 0.5% automatically to breast cancer research.
          100% on-chain. Fully transparent.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="bg-white rounded-2xl p-5 border border-pink-100 text-center">
          <div className="flex items-center justify-center w-10 h-10 bg-pink-100 rounded-full mx-auto mb-2">
            <DollarSign className="text-pink-500" size={20} />
          </div>
          <div className="text-3xl font-black text-pink-700">
            {totalSol.toFixed(2)} SOL
          </div>
          {totalUSD > 0 && (
            <div className="text-sm text-pink-400 mt-1">
              ≈ ${totalUSD.toFixed(2)} USD
            </div>
          )}
          <div className="text-xs text-pink-300 mt-1">Total donated</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-pink-100 text-center">
          <div className="flex items-center justify-center w-10 h-10 bg-pink-100 rounded-full mx-auto mb-2">
            <TrendingUp className="text-pink-500" size={20} />
          </div>
          <div className="text-3xl font-black text-pink-700">
            {totalDonations.toLocaleString()}
          </div>
          <div className="text-xs text-pink-300 mt-1">Tokens launched</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-pink-100 text-center">
          <div className="flex items-center justify-center w-10 h-10 bg-pink-100 rounded-full mx-auto mb-2">
            <Heart className="text-pink-500" size={20} />
          </div>
          <div className="text-3xl font-black text-pink-700">
            {stats.donationPerLaunchSol} SOL
          </div>
          <div className="text-xs text-pink-300 mt-1">Per token launched</div>
        </div>
      </div>

      {/* Charity info */}
      <div className="bg-gradient-to-br from-pink-500 to-pink-700 rounded-2xl p-6 text-white mb-8">
        <div className="flex items-start gap-4">
          <div className="text-5xl">🎀</div>
          <div>
            <h2 className="text-xl font-black">Breast Cancer Research Foundation</h2>
            <p className="text-pink-200 mt-2 text-sm leading-relaxed">
              The BCRF is the highest-rated breast cancer organization in the U.S.,
              with 91 cents of every dollar going directly to research and awareness programs.
              Since 1993, BCRF has invested over $1 billion in cancer research.
            </p>
            <a
              href="https://www.bcrf.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-3 bg-white text-pink-600 px-4 py-2 rounded-full text-sm font-bold hover:bg-pink-50 transition-colors"
            >
              Visit BCRF.org <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* Donation log */}
      <div className="bg-white rounded-2xl border border-pink-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-pink-100">
          <h3 className="font-bold text-pink-800">Recent Donations</h3>
          <p className="text-xs text-pink-400 mt-0.5">
            All donations are on-chain and verifiable on Solana Explorer
          </p>
        </div>
        <div className="divide-y divide-pink-50">
          {tokens.length === 0 ? (
            <div className="text-center py-10 text-pink-300">
              <p className="text-sm">No tokens launched yet. Be first! 🎀</p>
            </div>
          ) : (
            tokens.map((t: any) => (
              <div
                key={t.mint}
                className="flex items-center justify-between px-5 py-3 hover:bg-pink-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                    <Heart size={14} className="text-pink-500" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-pink-800">
                      {stats.donationPerLaunchSol} SOL donated — ${t.symbol}
                    </div>
                    <div className="text-xs text-pink-400">
                      {new Date(t.createdAt).toLocaleDateString()} · by{" "}
                      {t.creator.slice(0, 4)}...{t.creator.slice(-4)}
                    </div>
                  </div>
                </div>
                <a
                  href={`/token/${t.mint}`}
                  className="flex items-center gap-1 text-xs text-pink-400 hover:text-pink-600 font-bold"
                >
                  View <ExternalLink size={10} />
                </a>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="text-center mt-10">
        <p className="text-pink-500 font-medium mb-3">
          Want to contribute? Launch or trade a token.
        </p>
        <a
          href="/create"
          className="inline-flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-6 py-3 rounded-full font-bold transition-all pink-glow hover:scale-105"
        >
          🎀 Launch a Token
        </a>
      </div>
    </div>
  );
}
