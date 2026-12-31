import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "PredictionEdge AI", description: "Prediction-market research, AI signals, and paper trading." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
