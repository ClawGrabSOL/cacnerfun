import { PublicKey } from "@solana/web3.js";

// Platform config
export const PLATFORM_FEE_BPS = 50; // 0.5% = 50 basis points
export const CHARITY_WALLET = new PublicKey(
  // Breast Cancer Research Foundation Solana wallet (replace with verified address)
  "BCRFund1111111111111111111111111111111111111"
);

// Bonding curve config
export const INITIAL_PRICE_LAMPORTS = 30_000; // 0.00003 SOL per token
export const GRADUATION_MARKET_CAP_SOL = 85; // Graduate to Raydium at 85 SOL
export const TOTAL_SUPPLY = 1_000_000_000; // 1 billion tokens
export const DEV_ALLOCATION = 0.02; // 2% to dev on creation

// Solana RPC
export const RPC_ENDPOINT =
  process.env.NEXT_PUBLIC_RPC_ENDPOINT ||
  "https://api.devnet.solana.com";

// Charity info
export const CHARITY_NAME = "Breast Cancer Research Foundation";
export const CHARITY_URL = "https://www.bcrf.org/";
export const CHARITY_DESCRIPTION =
  "100% of platform fees are automatically donated to breast cancer research.";

// Social
export const TWITTER_URL = "https://twitter.com/cancerfun";
export const TELEGRAM_URL = "https://t.me/cancerfun";
