import type {Metadata} from 'next';
import Link from 'next/link';
import {Activity} from 'lucide-react';
import {api} from '@/lib/market';
import type {ProviderStatus} from '@pulse/contracts';
import {Header} from '@/components/header';
import './style.css';
export const metadata:Metadata={title:{default:'Market Pulse | Thị trường hàng hóa Việt Nam',template:'%s | Market Pulse'},description:'Giá cà phê, hồ tiêu, sầu riêng và vàng tại Việt Nam. Tra cứu nguồn, thời điểm công bố và lịch sử giá.'};
export default async function Layout({children}:{children:React.ReactNode}){const statuses=await api<ProviderStatus[]>('providers/status').catch(()=>[]);const last=statuses.flatMap(s=>s.lastSuccess?[s.lastSuccess]:[]).sort().at(-1)??null;return <html lang="vi"><body><Header lastSync={last}/><main className="shell">{children}</main><footer className="footer"><div><Activity size={16}/> Market Pulse <span>·</span> Vietnam Commodity Market Intelligence</div><Link href="/data-sources">Nguồn và phương pháp</Link></footer></body></html>;}
