import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type NormalizedMarket = {
  id: string; exchange: "Kalshi" | "Polymarket"; title: string;
  category: string; status: string; yesPrice: number | null;
  volume: number | null; liquidity: number | null; closeTime: string | null;
  url: string | null; sourceUpdatedAt: string;
};

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
function firstNumber(...values: unknown[]): number | null {
  for (const value of values) { const parsed = num(value); if (parsed !== null) return parsed; }
  return null;
}
function polymarketProbability(market: any): number | null {
  try {
    const prices = typeof market.outcomePrices === "string" ? JSON.parse(market.outcomePrices) : market.outcomePrices;
    if (Array.isArray(prices) && prices.length) return num(prices[0]);
  } catch {}
  return null;
}

export async function GET() {
  const fetchedAt = new Date().toISOString();
  const results = await Promise.allSettled([
    fetch("https://external-api-read.kalshi.com/trade-api/v2/markets?status=open&limit=100", {
      headers: { accept: "application/json" }, cache: "no-store",
      signal: AbortSignal.timeout(12000),
    }).then(async response => {
      if (!response.ok) throw new Error(`Kalshi returned HTTP ${response.status}`);
      const body = await response.json();
      return (body.markets ?? []).map((m: any): NormalizedMarket => ({
        id: String(m.ticker), exchange: "Kalshi", title: m.title ?? m.subtitle ?? m.ticker,
        category: m.category ?? "Uncategorized", status: m.status ?? "open",
        yesPrice: firstNumber(m.yes_bid_dollars, m.last_price_dollars, m.yes_ask_dollars,
          m.yes_bid, m.last_price, m.yes_ask),
        volume: firstNumber(m.volume_24h, m.volume), liquidity: firstNumber(m.open_interest),
        closeTime: m.close_time ?? m.expiration_time ?? null,
        url: m.ticker ? `https://kalshi.com/markets/${encodeURIComponent(m.ticker)}` : null,
        sourceUpdatedAt: fetchedAt,
      }));
    }),
    fetch("https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume&ascending=false&limit=100", {
      headers: { accept: "application/json" }, cache: "no-store",
      signal: AbortSignal.timeout(12000),
    }).then(async response => {
      if (!response.ok) throw new Error(`Polymarket returned HTTP ${response.status}`);
      const body = await response.json();
      return (Array.isArray(body) ? body : []).map((m: any): NormalizedMarket => ({
        id: String(m.conditionId ?? m.id), exchange: "Polymarket",
        title: m.question ?? m.title ?? "Untitled market",
        category: m.category ?? "Uncategorized", status: m.closed ? "closed" : "open",
        yesPrice: polymarketProbability(m), volume: firstNumber(m.volume24hr, m.volume),
        liquidity: firstNumber(m.liquidityNum, m.liquidity),
        closeTime: m.endDate ?? null,
        url: m.slug ? `https://polymarket.com/event/${encodeURIComponent(m.slug)}` : null,
        sourceUpdatedAt: fetchedAt,
      }));
    }),
  ]);

  const markets: NormalizedMarket[] = [];
  const errors: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") markets.push(...result.value);
    else errors.push(index === 0 ? `Kalshi: ${String(result.reason)}` : `Polymarket: ${String(result.reason)}`);
  });
  markets.sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0));
  return NextResponse.json({ markets, fetchedAt, sources: {
    kalshi: results[0].status === "fulfilled" ? "connected" : "unavailable",
    polymarket: results[1].status === "fulfilled" ? "connected" : "unavailable",
  }, errors }, { headers: { "Cache-Control": "no-store" } });
}
