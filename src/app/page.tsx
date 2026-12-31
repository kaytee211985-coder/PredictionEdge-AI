"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
type Market={id:string;exchange:"Kalshi"|"Polymarket";title:string;category:string;status:string;yesPrice:number|null;volume:number|null;liquidity:number|null;closeTime:string|null;url:string|null;sourceUpdatedAt:string};
type Feed={markets:Market[];fetchedAt:string;sources:{kalshi:string;polymarket:string};errors:string[]};
const probability=(v:number|null)=>v===null?"—":`${(v*100).toFixed(1)}%`;
const volume=(v:number|null)=>v===null?"—":v.toLocaleString("en-US",{maximumFractionDigits:0});
const logValue=(v:number|null)=>v!==null&&v>0?Math.log10(v+1):0;
function researchScore(m:Market,maxVolume:number,maxLiquidity:number){
 const volumePart=maxVolume?logValue(m.volume)/maxVolume*45:0;
 const liquidityPart=maxLiquidity?logValue(m.liquidity)/maxLiquidity*35:0;
 return Math.round(volumePart+liquidityPart+(m.yesPrice!==null?10:0)+(m.closeTime?10:0));
}
function buildBrief(m:Market,score:number){
 const priority=score>=70?"High":score>=40?"Moderate":"Low";
 const supporting:string[]=[];
 const cautions:string[]=[];
 if(m.volume!==null&&m.volume>0)supporting.push(`Reported volume is ${volume(m.volume)}, giving this market measurable activity.`);
 else cautions.push("Reported volume is missing or zero, so activity cannot be assessed.");
 if(m.liquidity!==null&&m.liquidity>0)supporting.push(`Reported liquidity is ${volume(m.liquidity)}, a useful first-pass depth indicator.`);
 else cautions.push("Liquidity data is missing or zero; the displayed market may be difficult to trade.");
 if(m.yesPrice!==null)supporting.push(`A current indicative Yes price is available at ${probability(m.yesPrice)}.`);
 else cautions.push("No usable Yes price was supplied by the feed.");
 if(m.closeTime)supporting.push(`A close date is published: ${new Date(m.closeTime).toLocaleString()}.`);
 else cautions.push("A close date was not supplied, so timing needs manual verification.");
 cautions.push("Volume units and definitions can differ between exchanges; do not compare raw figures across platforms as if they were identical.");
 cautions.push("The feed does not include price history, resolution-source analysis, news evidence, or executable bid/ask depth.");
 return {priority,supporting,cautions};
}
export default function Home(){
 const [feed,setFeed]=useState<Feed|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[exchange,setExchange]=useState("All"),[search,setSearch]=useState(""),[selectedId,setSelectedId]=useState("");
 const refresh=useCallback(async()=>{setLoading(true);setError("");try{const r=await fetch("/api/markets",{cache:"no-store"});if(!r.ok)throw new Error(`Market feed returned HTTP ${r.status}`);const d:Feed=await r.json();setFeed(d);if(!d.markets.length&&d.errors.length)setError(d.errors.join(" · "));}catch(e){setError(e instanceof Error?e.message:"Unable to load market data.");}finally{setLoading(false);}},[]);
 useEffect(()=>{void refresh();},[refresh]);
 const ranked=useMemo(()=>{
  const all=feed?.markets??[];
  const maxVolume=Math.max(0,...all.map(m=>logValue(m.volume)));
  const maxLiquidity=Math.max(0,...all.map(m=>logValue(m.liquidity)));
  return all.map(m=>({...m,researchScore:researchScore(m,maxVolume,maxLiquidity)})).sort((a,b)=>b.researchScore-a.researchScore);
 },[feed]);
 const filtered=useMemo(()=>ranked.filter(m=>(exchange==="All"||m.exchange===exchange)&&(m.title.toLowerCase().includes(search.toLowerCase())||m.category.toLowerCase().includes(search.toLowerCase()))),[ranked,exchange,search]);
 const selected=ranked.find(m=>m.exchange+":"+m.id===selectedId)??null;
 const brief=selected?buildBrief(selected,selected.researchScore):null;
 return <main className="shell"><header className="topbar"><a className="brand" href="/">P<span>E</span> / AI</a><span className="phase">RESEARCH MODE · LIVE TRADING OFF</span></header>
 <section className="dashboardHero"><p className="eyebrow">PREDICTION MARKET INTELLIGENCE</p><h1>Market <em>scanner</em></h1><p className="intro">Live public market listings from Kalshi and Polymarket. Research data only—no account connection or trading credentials required.</p><div className="feedActions"><button className="primary" onClick={()=>void refresh()} disabled={loading}>{loading?"Refreshing…":"Refresh markets"}</button><span className="muted">{feed?`Updated ${new Date(feed.fetchedAt).toLocaleTimeString()}`:"Waiting for first feed"}</span></div></section>
 <section className="stats"><article className="stat"><span>Markets loaded</span><strong>{feed?.markets.length??"—"}</strong></article><article className="stat"><span>Kalshi</span><strong className={feed?.sources.kalshi==="connected"?"online":""}>{feed?.sources.kalshi??"…"}</strong></article><article className="stat"><span>Polymarket</span><strong className={feed?.sources.polymarket==="connected"?"online":""}>{feed?.sources.polymarket??"…"}</strong></article></section>
 {error&&<div className="errorNotice">{error}</div>}{feed?.errors.map(x=><p className="feedError" key={x}>{x}</p>)}
 <section className="marketPanel"><div className="marketHeader"><div><p className="eyebrow">LIVE PUBLIC DATA</p><h2>Research priority</h2></div><span className="muted">{filtered.length} shown · ranked highest first</span></div>
 <div className="filters"><input aria-label="Search markets" placeholder="Search markets or categories…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter exchange" value={exchange} onChange={e=>setExchange(e.target.value)}><option>All</option><option>Kalshi</option><option>Polymarket</option></select></div>
 <div className="tableWrap"><table><thead><tr><th>Market</th><th>Exchange</th><th>Research score</th><th>Yes price*</th><th>Volume</th><th>Closes</th><th>Brief</th></tr></thead><tbody>{loading&&!feed?<tr><td colSpan={7}>Loading public market feeds…</td></tr>:filtered.length?filtered.map(m=><tr key={m.exchange+m.id}><td className="marketTitle">{m.url?<a href={m.url} target="_blank" rel="noreferrer">{m.title}</a>:m.title}<small>{m.category}</small></td><td><span className="exchangeTag">{m.exchange}</span></td><td><strong>{m.researchScore}/100</strong></td><td>{probability(m.yesPrice)}</td><td>{volume(m.volume)}</td><td>{m.closeTime?new Date(m.closeTime).toLocaleDateString():"—"}</td><td><button className="briefButton" onClick={()=>setSelectedId(m.exchange+":"+m.id)}>Analyze</button></td></tr>):<tr><td colSpan={7}>{loading?"Refreshing…":"No markets match this search."}</td></tr>}</tbody></table></div>
 <p className="footnote">Research score is a sorting heuristic based on relative reported volume (45%), liquidity (35%), and availability of price and close-time data (10% each). It is not an estimated probability, prediction, or evidence of a profitable edge. Source volume units may differ across exchanges.</p></section>
 {selected&&brief&&<section className="briefPanel"><div className="marketHeader"><div><p className="eyebrow">FIRST-PASS MARKET REVIEW</p><h2>{selected.title}</h2><p className="muted">{selected.exchange} · {selected.category}</p></div><button className="briefButton" onClick={()=>setSelectedId("")}>Close brief</button></div><div className="briefSummary"><strong>{brief.priority} research priority</strong><span>Score {selected.researchScore}/100 · Not a directional signal</span></div><div className="briefColumns"><div><h3>What the feed supports</h3>{brief.supporting.length?<ul>{brief.supporting.map(x=><li key={x}>{x}</li>)}</ul>:<p>There is not enough positive feed data to summarize.</p>}</div><div><h3>What remains uncertain</h3><ul>{brief.cautions.map(x=><li key={x}>{x}</li>)}</ul></div></div><p className="footnote">This is a deterministic data-quality and attention screen, not an external-news AI analysis. It does not recommend Yes or No. Verify the full contract wording and resolution rules at the exchange before drawing conclusions.</p></section>}
 <section className="notice"><strong>Research, not a promise.</strong><p>These first-pass briefs use only fields returned by the public market feeds. They do not claim to know why a market is moving, and they do not include external news or evidence. AI-assisted source research and paper-trade simulation are later steps. No live order execution is enabled.</p></section><footer>PredictionEdge AI <span>Stage 4 · First-pass research briefs · Paper trading only</span></footer></main>;
}
