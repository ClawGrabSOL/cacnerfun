export interface Token {
  mint: string;
  name: string;
  symbol: string;
  description: string;
  image: string;
  creator: string;
  createdAt: number;
  tokensSold: number;
  marketCapSol: number;
  marketCapUsd: number;
  volume24h: number;
  replies: number;
  graduated: boolean;
  telegram?: string;
  twitter?: string;
  website?: string;
}

export interface Trade {
  signature: string;
  type: "buy" | "sell";
  wallet: string;
  tokenAmount: number;
  solAmount: number;
  timestamp: number;
  price: number;
}

export interface Comment {
  id: string;
  wallet: string;
  text: string;
  timestamp: number;
  likes: number;
}

export interface CreateTokenForm {
  name: string;
  symbol: string;
  description: string;
  image: File | null;
  telegram: string;
  twitter: string;
  website: string;
}
