import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { History, Listing, Overview, ProviderStatus } from '@pulse/contracts';
import { api, today } from '@/lib/market';
import { overviewOutlooks } from '@/lib/outlook';
import { Hero } from '@/components/hero';
import { Cards } from '@/components/cards';
import { Motion } from '@/components/motion';
import { HistoryPanel } from '@/components/history';
import { Regional } from '@/components/regional';
import { StatusPanel, Recent } from '@/components/panels';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [overview, history, status, list] = await Promise.all([
    api<Overview[]>('market/overview'), api<History[]>('prices/history'),
    api<ProviderStatus[]>('providers/status'), api<Listing[]>('prices/regional'),
  ]);
  const date = today();
  const preferredSeries = Object.fromEntries(overview.flatMap(o => o.listing ? [[o.commodity.slug, o.listing.id]] : []));
  const outlooks = await overviewOutlooks(overview);

  return <>
    <Motion mode="intro" className="market-intro">
      <Hero date={date} count={overview.filter(s => s.listing?.quote).length}/>
      <section className="overview" id="bang-gia" aria-labelledby="market-prices">
        <div className="section-title" data-enter>
          <h2 id="market-prices">Bảng giá thị trường</h2>
          <Link className="text-link" href="/commodities">Xem danh mục <ArrowUpRight size={16}/></Link>
        </div>
        <Cards items={overview} outlooks={outlooks}/>
      </section>
    </Motion>
    <Motion mode="reveal" className="dashboard-grid">
      <HistoryPanel initial={history} date={date} preferredSeries={preferredSeries}/>
      <StatusPanel items={status}/>
    </Motion>
    <Motion mode="reveal" className="market-section"><Regional all={list}/></Motion>
    <Motion mode="reveal" className="market-section"><Recent history={history}/></Motion>
  </>;
}
