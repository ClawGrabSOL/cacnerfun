import BigNumber from "bignumber.js";
import { INITIAL_PRICE_LAMPORTS, TOTAL_SUPPLY, PLATFORM_FEE_BPS } from "./constants";

// Simple linear bonding curve: price = base_price + (k * supply_sold)
// k determines the slope
const K = new BigNumber("0.000000035"); // curve steepness

export function getBuyPrice(tokensSold: number, tokenAmount: number): {
  price: number;
  fee: number;
  total: number;
  pricePerToken: number;
} {
  const sold = new BigNumber(tokensSold);
  const amount = new BigNumber(tokenAmount);
  const base = new BigNumber(INITIAL_PRICE_LAMPORTS);

  // Integral of price curve from sold to sold+amount
  // price(x) = base + k*x
  // ∫ from a to b = base*(b-a) + k/2*(b²-a²)
  const a = sold;
  const b = sold.plus(amount);

  const cost = base
    .times(b.minus(a))
    .plus(K.div(2).times(b.pow(2).minus(a.pow(2))));

  const costLamports = cost.integerValue(BigNumber.ROUND_CEIL).toNumber();
  const fee = Math.ceil((costLamports * PLATFORM_FEE_BPS) / 10000);
  const total = costLamports + fee;
  const pricePerToken = costLamports / tokenAmount;

  return { price: costLamports, fee, total, pricePerToken };
}

export function getSellPrice(tokensSold: number, tokenAmount: number): {
  price: number;
  fee: number;
  received: number;
  pricePerToken: number;
} {
  const sold = new BigNumber(tokensSold);
  const amount = new BigNumber(tokenAmount);
  const base = new BigNumber(INITIAL_PRICE_LAMPORTS);

  const b = sold;
  const a = sold.minus(amount);

  const proceeds = base
    .times(b.minus(a))
    .plus(K.div(2).times(b.pow(2).minus(a.pow(2))));

  const proceedsLamports = proceeds.integerValue(BigNumber.ROUND_FLOOR).toNumber();
  const fee = Math.ceil((proceedsLamports * PLATFORM_FEE_BPS) / 10000);
  const received = proceedsLamports - fee;
  const pricePerToken = proceedsLamports / tokenAmount;

  return { price: proceedsLamports, fee, received, pricePerToken };
}

export function getCurrentPrice(tokensSold: number): number {
  // price at current point on curve (lamports per token)
  return (
    INITIAL_PRICE_LAMPORTS + K.times(tokensSold).toNumber()
  );
}

export function getMarketCap(tokensSold: number): number {
  const price = getCurrentPrice(tokensSold);
  return (price * TOTAL_SUPPLY) / 1e9; // in SOL
}

export function getProgressPercent(tokensSold: number): number {
  // Progress toward graduation (85 SOL market cap)
  const marketCapSol = getMarketCap(tokensSold);
  return Math.min(100, (marketCapSol / 85) * 100);
}

export function formatSol(lamports: number): string {
  return (lamports / 1e9).toFixed(6).replace(/\.?0+$/, "") + " SOL";
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(2) + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(2) + "K";
  return n.toString();
}
