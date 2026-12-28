import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import type {History,Listing,Overview,ProviderStatus} from '@pulse/contracts';
import {api,today} from '@/lib/market';
import {overviewOutlooks} from '@/lib/outlook';
import {Hero} from '@/components/hero';
import {Cards} from '@/components/cards';
import {HistoryPanel} from '@/components/history';
import {Regional} from '@/components/regional';
import {StatusPanel,Recent} from '@/components/panels';
import {Reveal} from '@/components/reveal';
export const dynamic='force-dynamic';
export default async function Home(){
 const [overview,history,status,list]=await Promise.all([api<Overview[]>('market/overview'),api<History[]>('prices/history'),api<ProviderStatus[]>('providers/status'),api<Listing[]>('prices/regional')]);
 const outlooks=await overviewOutlooks(overview);
 return <><Hero date={today()} count={overview.filter(s=>s.listing?.quote).length}/><section className="overview"><div className="section-title"><h2>Bảng giá thị trường</h2><Link className="text-link" href="/commodities">Xem danh mục <ArrowUpRight size={15}/></Link></div><Cards items={overview} outlooks={outlooks}/></section><div className="dashboard-grid"><HistoryPanel initial={history} date={today()}/><StatusPanel items={status}/></div><Regional all={list}/><Recent history={history}/><Reveal/></>;
}
