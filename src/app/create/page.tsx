"use client";

import { useState, useRef } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { CreateTokenForm } from "@/lib/types";
import { CHARITY_NAME } from "@/lib/constants";
import { usePumpFun } from "@/hooks/usePumpFun";
import { Upload, Heart, Twitter, Send, Globe, AlertCircle, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

export default function CreatePage() {
  const { connected, publicKey } = useWallet();
  const { createToken, isReady } = usePumpFun();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [launchResult, setLaunchResult] = useState<{ mint: string; pumpUrl: string; sig: string } | null>(null);

  const [form, setForm] = useState<CreateTokenForm>({
    name: "",
    symbol: "",
    description: "",
    image: null,
    telegram: "",
    twitter: "",
    website: "",
  });
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) {
      toast.error("Image must be under 5MB");
      return;
    }
    setForm({ ...form, image: file });
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !publicKey) return;
    if (!form.name || !form.symbol || !form.description) {
      toast.error("Fill in all required fields");
      return;
    }
    if (form.symbol.length > 10) {
      toast.error("Symbol must be 10 chars or less");
      return;
    }

    setLoading(true);
    try {
      // Launch on pump.fun — uploads to IPFS, creates on-chain, signs via Phantom
      const result = await createToken({
        name: form.name,
        symbol: form.symbol.toUpperCase(),
        description: form.description,
        image: form.image,
        twitter: form.twitter,
        telegram: form.telegram,
        website: form.website,
        initialBuySol: 0, // optional: set to 0.05 to auto-buy on launch
      });

      // Save to local store (for our platform listing)
      await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          symbol: form.symbol.toUpperCase(),
          description: form.description,
          image: result.imageUrl,
          creator: publicKey!.toBase58(),
          mint: result.mint,
          telegram: form.telegram,
          twitter: form.twitter,
          website: form.website,
          pumpUrl: result.pumpUrl,
          signature: result.signature,
        }),
      });

      setLaunchResult({
        mint: result.mint,
        pumpUrl: result.pumpUrl,
        sig: result.signature,
      });

      toast.success(`🎀 $${form.symbol.toUpperCase()} is LIVE on pump.fun!`, {
        duration: 8000,
        style: { borderRadius: "12px", background: "#fff0f6", color: "#be185d" },
      });

    } catch (err: any) {
      toast.error(err.message || "Failed to launch token. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const CREATION_FEE_SOL = 0.02; // base creation fee

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-black text-pink-900">
          Launch Your Token 🎀
        </h1>
        <p className="text-pink-400 mt-2">
          Create a meme coin in seconds. 0.5% donated to breast cancer research.
        </p>
      </div>

      {/* Charity notice */}
      <div className="bg-pink-50 border border-pink-200 rounded-2xl p-4 mb-6 flex gap-3">
        <Heart className="text-pink-500 shrink-0 mt-0.5" size={20} />
        <div>
          <p className="text-sm font-bold text-pink-700">Fighting Cancer Together</p>
          <p className="text-xs text-pink-500 mt-0.5">
            A <strong>0.5%</strong> fee is automatically deducted on every token launch
            and donated directly to the <strong>{CHARITY_NAME}</strong>. No middlemen.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Image upload */}
        <div>
          <label className="text-sm font-bold text-pink-700 block mb-2">
            Token Image <span className="text-pink-400 font-normal">(optional)</span>
          </label>
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-pink-200 rounded-2xl p-6 text-center cursor-pointer hover:border-pink-400 hover:bg-pink-50/50 transition-all"
          >
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-24 h-24 rounded-xl object-cover mx-auto"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-pink-400">
                <Upload size={32} className="text-pink-300" />
                <p className="text-sm font-medium">Click to upload image</p>
                <p className="text-xs">PNG, JPG, GIF up to 5MB</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="text-sm font-bold text-pink-700 block mb-1.5">
            Token Name <span className="text-pink-500">*</span>
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Pink Pepe"
            maxLength={32}
            required
            className="w-full bg-white border border-pink-200 rounded-xl px-4 py-3 text-pink-900 focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 transition-all"
          />
        </div>

        {/* Symbol */}
        <div>
          <label className="text-sm font-bold text-pink-700 block mb-1.5">
            Ticker Symbol <span className="text-pink-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-pink-400 font-bold">
              $
            </span>
            <input
              type="text"
              value={form.symbol}
              onChange={(e) =>
                setForm({ ...form, symbol: e.target.value.toUpperCase() })
              }
              placeholder="PPEPE"
              maxLength={10}
              required
              className="w-full bg-white border border-pink-200 rounded-xl pl-8 pr-4 py-3 text-pink-900 font-mono font-bold uppercase focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 transition-all"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-sm font-bold text-pink-700 block mb-1.5">
            Description <span className="text-pink-500">*</span>
          </label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Tell the world about your token..."
            maxLength={500}
            rows={3}
            required
            className="w-full bg-white border border-pink-200 rounded-xl px-4 py-3 text-pink-900 resize-none focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-100 transition-all"
          />
          <p className="text-xs text-pink-300 text-right mt-1">
            {form.description.length}/500
          </p>
        </div>

        {/* Socials */}
        <div className="space-y-3">
          <label className="text-sm font-bold text-pink-700 block">
            Socials <span className="text-pink-400 font-normal">(optional)</span>
          </label>
          <div className="flex items-center gap-3">
            <Twitter size={18} className="text-pink-400 shrink-0" />
            <input
              type="url"
              value={form.twitter}
              onChange={(e) => setForm({ ...form, twitter: e.target.value })}
              placeholder="https://twitter.com/yourtoken"
              className="flex-1 bg-white border border-pink-200 rounded-xl px-4 py-2.5 text-sm text-pink-900 focus:outline-none focus:border-pink-400 transition-all"
            />
          </div>
          <div className="flex items-center gap-3">
            <Send size={18} className="text-pink-400 shrink-0" />
            <input
              type="url"
              value={form.telegram}
              onChange={(e) => setForm({ ...form, telegram: e.target.value })}
              placeholder="https://t.me/yourtoken"
              className="flex-1 bg-white border border-pink-200 rounded-xl px-4 py-2.5 text-sm text-pink-900 focus:outline-none focus:border-pink-400 transition-all"
            />
          </div>
          <div className="flex items-center gap-3">
            <Globe size={18} className="text-pink-400 shrink-0" />
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://yourtoken.com"
              className="flex-1 bg-white border border-pink-200 rounded-xl px-4 py-2.5 text-sm text-pink-900 focus:outline-none focus:border-pink-400 transition-all"
            />
          </div>
        </div>

        {/* Fee summary */}
        <div className="bg-pink-50 border border-pink-100 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-pink-500">Creation fee</span>
            <span className="font-bold text-pink-800">{CREATION_FEE_SOL} SOL</span>
          </div>
          <div className="flex justify-between">
            <span className="text-pink-500 flex items-center gap-1">
              <Heart size={12} />
              Charity donation (0.5%)
            </span>
            <span className="font-bold text-pink-500">Auto on every trade</span>
          </div>
          <div className="flex items-start gap-2 pt-2 border-t border-pink-200">
            <AlertCircle size={14} className="text-pink-400 shrink-0 mt-0.5" />
            <p className="text-xs text-pink-400">
              Token will launch on a bonding curve. Graduates to Raydium at 85 SOL market cap.
            </p>
          </div>
        </div>

        {/* Submit */}
        {/* Success state */}
        {launchResult && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center space-y-3">
            <div className="text-3xl">🎀</div>
            <p className="font-black text-green-700 text-lg">Token is LIVE!</p>
            <p className="text-sm text-green-600 font-mono break-all">{launchResult.mint}</p>
            <div className="flex flex-col gap-2">
              <a
                href={launchResult.pumpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-3 rounded-xl font-bold transition-colors"
              >
                View on pump.fun <ExternalLink size={16} />
              </a>
              <a
                href={`/token/${launchResult.mint}`}
                className="flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-3 rounded-xl font-bold transition-colors"
              >
                View on cancerfun 🎀
              </a>
              <a
                href={`https://solscan.io/tx/${launchResult.sig}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-green-400 hover:text-green-600 underline"
              >
                View transaction on Solscan
              </a>
            </div>
          </div>
        )}

        {!launchResult && connected ? (
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-pink-500 hover:bg-pink-600 text-white font-black text-lg rounded-xl transition-all pink-glow hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin">🎀</span>
                Uploading to IPFS &amp; launching on-chain...
              </span>
            ) : (
              "🎀 Launch on pump.fun"
            )}
          </button>
        ) : !launchResult && (
          <div className="text-center">
            <p className="text-sm text-pink-400 mb-3">
              Connect your wallet to launch
            </p>
            <WalletMultiButton
              style={{
                width: "100%",
                justifyContent: "center",
                backgroundColor: "#ec4899",
                borderRadius: "12px",
                fontWeight: "700",
                fontSize: "16px",
                height: "56px",
              }}
            />
          </div>
        )}
      </form>
    </div>
  );
}
