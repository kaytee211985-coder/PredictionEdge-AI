# PredictionEdge AI

AI-assisted prediction-market research for Kalshi and Polymarket.

## Current phase
Read-only market intelligence and paper trading. Live-money order execution is deliberately disabled.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth + Postgres + Row Level Security
- Public market-data adapters (provider-specific terms and availability apply)

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set the Supabase project URL and publishable key.
3. Run `npm install` and `npm run dev`.

Never put service-role keys, exchange API secrets, wallet private keys, or signing credentials in browser code or commit them to Git.

## Safety
Signals are research estimates, not guarantees. Compare full contract wording, resolution sources, close times, fees, and liquidity before interpreting cross-market differences. Paper trading only; no live order placement is implemented.
