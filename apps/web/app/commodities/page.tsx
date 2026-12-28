import type {Overview} from '@pulse/contracts';import {api} from '@/lib/market';import {Catalog} from '@/components/catalog';
import {overviewOutlooks} from '@/lib/outlook';
export const metadata={title:'Danh mục hàng hóa'};
export default async function Commodities(){const items=await api<Overview[]>('market/overview');return <><div className="page-head"><div className="eyebrow">MARKET PULSE / HÀNG HÓA</div><h1>Danh mục hàng hóa</h1><p>Tra cứu giá và tình trạng dữ liệu của từng thị trường.</p></div><Catalog items={items} outlooks={await overviewOutlooks(items)}/></>;}
