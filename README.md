# PredictionEdge AI

AI-assisted prediction-market research for Kalshi and Polymarket.

## Current phase
Stage 2: read-only live market discovery. The `/api/markets` server route fetches public listings from Kalshi and Polymarket and normalizes them for the dashboard. No exchange credentials are required for these public reads. Live-money order execution remains disabled.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth + Postgres + Row Level Security
- Kalshi public market-data REST API
- Polymarket Gamma public market-data API

## Deployment
This application uses a Next.js server route at `/api/markets`. It must be deployed to a host that runs Next.js server functions (for example, Vercel). GitHub Pages static hosting cannot execute this API route, so it cannot power the live market scanner by itself.

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set the Supabase project URL and publishable key.
3. Run `npm install` and `npm run dev`.

Never put service-role keys, exchange API secrets, wallet private keys, or signing credentials in browser code or commit them to Git.

## Data notes
- Provider fields are normalized for display, but source-reported volume units are not necessarily comparable.
- Indicative prices are not guaranteed executable prices.
- Cross-market matching must compare exact contract wording, resolution sources, close times, fees, and liquidity.

## Safety
Signals are research estimates, not guarantees. Paper trading only; no live order placement is implemented.
