"use client";

import { useMemo } from "react";
import { getCurrentPrice, getProgressPercent } from "@/lib/bondingCurve";
import { TOTAL_SUPPLY } from "@/lib/constants";

interface Props {
  tokensSold: number;
}

export default function BondingCurveChart({ tokensSold }: Props) {
  const points = useMemo(() => {
    const steps = 50;
    const maxTokens = TOTAL_SUPPLY * 0.8; // show up to 80% of supply
    return Array.from({ length: steps + 1 }, (_, i) => {
      const tokens = (maxTokens / steps) * i;
      const price = getCurrentPrice(tokens) / 1e9; // to SOL
      return { tokens, price };
    });
  }, []);

  const currentProgress = getProgressPercent(tokensSold);
  const maxPrice = Math.max(...points.map((p) => p.price));
  const maxTokens = points[points.length - 1].tokens;

  const w = 400;
  const h = 150;
  const pad = { top: 10, right: 10, bottom: 30, left: 45 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  const toX = (tokens: number) => (tokens / maxTokens) * chartW;
  const toY = (price: number) => chartH - (price / maxPrice) * chartH;

  const pathData = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.tokens)} ${toY(p.price)}`)
    .join(" ");

  const areaData =
    pathData +
    ` L ${toX(points[points.length - 1].tokens)} ${chartH} L 0 ${chartH} Z`;

  const currentX = toX(tokensSold);
  const currentY = toY(getCurrentPrice(tokensSold) / 1e9);

  return (
    <div className="bg-white rounded-2xl p-4 border border-pink-100">
      <h3 className="text-sm font-bold text-pink-700 mb-3">Bonding Curve</h3>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        style={{ height: 160 }}
      >
        <defs>
          <linearGradient id="pinkGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ec4899" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <g transform={`translate(${pad.left},${pad.top})`}>
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
            <g key={frac}>
              <line
                x1={0}
                y1={chartH * (1 - frac)}
                x2={chartW}
                y2={chartH * (1 - frac)}
                stroke="#fce7f3"
                strokeWidth={1}
              />
              <text
                x={-5}
                y={chartH * (1 - frac) + 4}
                textAnchor="end"
                fontSize={9}
                fill="#f9a8d4"
              >
                {(maxPrice * frac).toFixed(6)}
              </text>
            </g>
          ))}

          {/* Area fill */}
          <path d={areaData} className="chart-area" />

          {/* Curve line */}
          <path d={pathData} className="chart-line" />

          {/* Current position */}
          {tokensSold > 0 && (
            <>
              <line
                x1={currentX}
                y1={0}
                x2={currentX}
                y2={chartH}
                stroke="#db2777"
                strokeWidth={1}
                strokeDasharray="4,2"
              />
              <circle
                cx={currentX}
                cy={currentY}
                r={5}
                fill="#ec4899"
                stroke="white"
                strokeWidth={2}
              />
            </>
          )}

          {/* X axis labels */}
          <text x={0} y={chartH + 15} fontSize={9} fill="#f9a8d4" textAnchor="middle">0</text>
          <text x={chartW / 2} y={chartH + 15} fontSize={9} fill="#f9a8d4" textAnchor="middle">500M</text>
          <text x={chartW} y={chartH + 15} fontSize={9} fill="#f9a8d4" textAnchor="middle">800M</text>
        </g>
      </svg>

      <div className="mt-2 flex justify-between items-center">
        <span className="text-xs text-pink-400">
          Progress to graduation: <strong className="text-pink-600">{currentProgress.toFixed(1)}%</strong>
        </span>
        <span className="text-xs text-pink-400">
          Target: <strong className="text-pink-600">85 SOL</strong> market cap
        </span>
      </div>
    </div>
  );
}
