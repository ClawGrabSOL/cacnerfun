"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { getBuyPrice, getSellPrice, formatSol } from "@/lib/bondingCurve";
import { Token } from "@/lib/types";
import { CHARITY_NAME } from "@/lib/constants";
import { ArrowUpRight, ArrowDownLeft, Heart } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  token: Token;
  onTradeSuccess?: () => void;
}

export default function TradePanel({ token, onTradeSuccess }: Props) {
  const { connected } = useWallet();
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const tokenAmount = parseFloat(amount) || 0;

  const quote =
    tokenAmount > 0
      ? mode === "buy"
        ? getBuyPrice(token.tokensSold, tokenAmount)
        : getSellPrice(token.tokensSold, tokenAmount)
      : null;

  const handleTrade = async () => {
    if (!connected) return;
    if (!tokenAmount || tokenAmount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    setLoading(true);
    try {
      // TODO: call Solana program here
      // The program will:
      // 1. Execute buy/sell on bonding curve
      // 2. Automatically deduct 0.5% fee
      // 3. Transfer fee to charity wallet
      await new Promise((r) => setTimeout(r, 1500)); // simulate
      toast.success(
        `${mode === "buy" ? "Bought" : "Sold"} ${tokenAmount.toLocaleString()} $${token.symbol}!`,
        {
          icon: mode === "buy" ? "🎀" : "💸",
          style: { borderRadius: "12px", background: "#fff0f6", color: "#be185d" },
        }
      );
      setAmount("");
      onTradeSuccess?.();
    } catch (err) {
      toast.error("Transaction failed");
    } finally {
      setLoading(false);
    }
  };

  const presets = ["1000", "10000", "100000", "1000000"];

  return (
    <div className="bg-white rounded-2xl border border-pink-100 overflow-hidden">
      {/* Buy/Sell toggle */}
      <div className="flex">
        <button
          onClick={() => setMode("buy")}
          className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
            mode === "buy"
              ? "bg-pink-500 text-white"
              : "bg-pink-50 text-pink-400 hover:bg-pink-100"
          }`}
        >
          <ArrowUpRight size={16} />
          Buy
        </button>
        <button
          onClick={() => setMode("sell")}
          className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
            mode === "sell"
              ? "bg-pink-800 text-white"
              : "bg-pink-50 text-pink-400 hover:bg-pink-100"
          }`}
        >
          <ArrowDownLeft size={16} />
          Sell
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Amount input */}
        <div>
          <label className="text-xs font-bold text-pink-500 uppercase tracking-wide">
            Token Amount (${token.symbol})
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="mt-1 w-full bg-pink-50 border border-pink-200 rounded-xl px-4 py-3 text-pink-900 font-bold text-lg focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-200 transition-all"
          />
          {/* Presets */}
          <div className="flex gap-2 mt-2">
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => setAmount(p)}
                className="flex-1 text-xs bg-pink-100 hover:bg-pink-200 text-pink-600 font-bold py-1.5 rounded-lg transition-colors"
              >
                {parseInt(p).toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        {/* Quote */}
        {quote && (
          <div className="bg-pink-50 rounded-xl p-3 space-y-1.5 text-sm">
            {mode === "buy" ? (
              <>
                <div className="flex justify-between">
                  <span className="text-pink-400">Cost</span>
                  <span className="font-bold text-pink-800">{formatSol(quote.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pink-400 flex items-center gap-1">
                    <Heart size={12} />
                    Charity fee (0.5%)
                  </span>
                  <span className="font-bold text-pink-500">{formatSol(quote.fee)}</span>
                </div>
                <div className="flex justify-between border-t border-pink-200 pt-1.5 mt-1.5">
                  <span className="font-bold text-pink-700">Total</span>
                  <span className="font-bold text-pink-900">{formatSol((quote as any).total)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-pink-400">Proceeds</span>
                  <span className="font-bold text-pink-800">{formatSol(quote.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pink-400 flex items-center gap-1">
                    <Heart size={12} />
                    Charity fee (0.5%)
                  </span>
                  <span className="font-bold text-pink-500">-{formatSol(quote.fee)}</span>
                </div>
                <div className="flex justify-between border-t border-pink-200 pt-1.5 mt-1.5">
                  <span className="font-bold text-pink-700">You receive</span>
                  <span className="font-bold text-pink-900">{formatSol((quote as any).received)}</span>
                </div>
              </>
            )}
            <p className="text-[10px] text-pink-300 mt-1">
              Fees auto-donated to {CHARITY_NAME} 🎀
            </p>
          </div>
        )}

        {/* CTA */}
        {connected ? (
          <button
            onClick={handleTrade}
            disabled={loading || !tokenAmount}
            className={`w-full py-3.5 rounded-xl font-bold text-white text-base transition-all ${
              mode === "buy"
                ? "bg-pink-500 hover:bg-pink-600 pink-glow"
                : "bg-pink-800 hover:bg-pink-900"
            } disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]`}
          >
            {loading
              ? "Processing..."
              : mode === "buy"
              ? `🎀 Buy $${token.symbol}`
              : `💸 Sell $${token.symbol}`}
          </button>
        ) : (
          <WalletMultiButton
            style={{
              width: "100%",
              justifyContent: "center",
              backgroundColor: "#ec4899",
              borderRadius: "12px",
              fontWeight: "700",
            }}
          />
        )}
      </div>
    </div>
  );
}
