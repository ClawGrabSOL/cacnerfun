import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "src", "data", "tokens.json");

function readTokens() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeTokens(tokens: any[]) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(tokens, null, 2));
}

// GET /api/tokens — list all tokens sorted by market cap
export async function GET() {
  const tokens = readTokens();
  // sort by marketCapUsd descending
  tokens.sort((a: any, b: any) => (b.marketCapUsd ?? 0) - (a.marketCapUsd ?? 0));
  return NextResponse.json(tokens);
}

// POST /api/tokens — create a new token on launch
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, symbol, description, image, creator, telegram, twitter, website, mint: providedMint, pumpUrl, signature } = body;

    if (!name || !symbol || !description || !creator) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const tokens = readTokens();

    // Check symbol uniqueness
    if (tokens.find((t: any) => t.symbol.toLowerCase() === symbol.toLowerCase())) {
      return NextResponse.json({ error: "Symbol already taken" }, { status: 409 });
    }

    const mint = providedMint || `LOCAL_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const newToken = {
      mint,
      name,
      symbol: symbol.toUpperCase(),
      description,
      image: image || `https://api.dicebear.com/7.x/shapes/svg?seed=${mint}&backgroundColor=ff69b4`,
      creator,
      createdAt: Date.now(),
      tokensSold: 0,
      marketCapSol: 0,
      marketCapUsd: 0,
      volume24h: 0,
      replies: 0,
      graduated: false,
      telegram: telegram || "",
      twitter: twitter || "",
      website: website || "",
      pumpUrl: pumpUrl || `https://pump.fun/${mint}`,
      signature: signature || "",
    };

    tokens.unshift(newToken);
    writeTokens(tokens);

    return NextResponse.json(newToken, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
