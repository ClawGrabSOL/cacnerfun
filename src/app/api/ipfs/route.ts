import { NextRequest, NextResponse } from "next/server";

// Proxy the pump.fun IPFS upload to avoid CORS issues in browser
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const res = await fetch("https://pump.fun/api/ipfs", {
      method: "POST",
      body: formData,
      headers: {
        // forward as multipart
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `pump.fun IPFS error: ${res.status} ${text}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
