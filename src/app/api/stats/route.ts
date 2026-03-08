import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "src", "data", "tokens.json");
const DONATION_PER_LAUNCH_SOL = 0.02;

function readTokens() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return [];
  }
}

export async function GET() {
  const tokens = readTokens();
  const totalLaunched = tokens.length;
  const totalDonatedSol = totalLaunched * DONATION_PER_LAUNCH_SOL;

  // Fetch SOL price for USD conversion
  let solPrice = 130;
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    solPrice = data?.solana?.usd ?? 130;
  } catch {}

  return NextResponse.json({
    totalLaunched,
    totalDonatedSol,
    totalDonatedUsd: totalDonatedSol * solPrice,
    donationPerLaunchSol: DONATION_PER_LAUNCH_SOL,
    solPrice,
  });
}
