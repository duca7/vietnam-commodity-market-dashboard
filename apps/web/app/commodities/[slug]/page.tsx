import {SeriesPicker} from '@/components/series-picker';
import {loadOutlook} from '@/lib/outlook';
import Link from 'next/link';import {notFound} from 'next/navigation';import type {History,Insights,Listing,Overview} from '@pulse/contracts';import {api,names,slugs,today} from '@/lib/market';import {Cards} from '@/components/cards';import {HistoryPanel} from '@/components/history';import {Regional} from '@/components/regional';import {Recent} from '@/components/panels';import {Trends} from '@/components/trends';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return {title:names[slugs.find(s=>s===slug)??'gold']};}
export default async function Detail({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{seriesId?:string}>}){const {slug}=await params;const valid=slugs.find(s=>s===slug);if(!valid)notFound();const query='?commodity='+valid;
 const [overview,history,regional,insights,listings]=await Promise.all([api<Overview[]>('market/overview'+query),api<History[]>('prices/history'+query+'&limit=100'),api<Listing[]>('prices/regional'+query),api<Insights>('market/insights'+query),api<Listing[]>('prices/latest'+query+'&limit=100')]);
 const requested=Number((await searchParams).seriesId);
 const selected=listings.find(s=>s.id===requested)??overview[0]?.listing;
 const outlook=selected?await loadOutlook(selected.id):null;
 return <><div className="page-head"><Link className="eyebrow" href="/commodities">HÀNG HÓA / CHI TIẾT</Link><h1>{names[valid]}</h1></div>{selected&&<SeriesPicker options={listings} selected={selected}/>}<div className="detail-grid"><Cards items={overview.map(o=>({...o,listing:selected??null}))} outlooks={selected?{[selected.id]:outlook}:{}}/><HistoryPanel key={selected?.id} fixed={valid} date={today()} initial={history} fixedSeries={selected?.id} outlook={outlook}/></div><Regional fixed={valid} all={regional}/><Trends data={insights}/><Recent history={history}/></>;
}
