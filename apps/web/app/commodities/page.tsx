import type { Overview } from '@pulse/contracts';
import { api } from '@/lib/market';
import { Catalog } from '@/components/catalog';
import { Motion } from '@/components/motion';
import { PageHeading } from '@/components/page-heading';
import { overviewOutlooks } from '@/lib/outlook';

export const metadata = { title: 'Danh mục hàng hóa' };

export default async function Commodities() {
  const items = await api<Overview[]>('market/overview');
  return <Motion mode="intro">
    <PageHeading title="Danh mục hàng hóa"/>
    <Catalog items={items} outlooks={await overviewOutlooks(items)}/>
  </Motion>;
}
