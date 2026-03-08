let cachedPrice: number | null = null;
let cacheTime = 0;
const CACHE_TTL = 60_000; // 1 min

export async function getSolPrice(): Promise<number> {
  if (cachedPrice && Date.now() - cacheTime < CACHE_TTL) return cachedPrice;
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    cachedPrice = data?.solana?.usd ?? 130;
    cacheTime = Date.now();
    return cachedPrice!;
  } catch {
    return cachedPrice ?? 130; // fallback
  }
}
