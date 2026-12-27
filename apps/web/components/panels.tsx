import Link from 'next/link';
import {ArrowUpRight,Database,History as Clock} from 'lucide-react';
import type {History,ProviderStatus} from '@pulse/contracts';
import {dateLabel,fieldName,fields,number,timeLabel,unitName} from '@/lib/market';
export function StatusPanel({items}:{items:ProviderStatus[]}){
 const last=items.map(s=>s.lastSuccess).filter((s):s is string=>!!s).sort().at(-1);
 return <aside className="panel status-panel"><div className="eyebrow"><Database size={13}/> THU THẬP DỮ LIỆU</div><h2>Trạng thái nguồn</h2><div className="source-list">{items.map(s=><div key={s.slug}><span className={'dot '+(s.status==='SUCCESS'?'current':s.status==='FAILED'?'failed':'')}/><b>{s.name}</b><small>{!s.enabled?'Chờ xác minh':s.status==='SUCCESS'?'Đã đồng bộ':s.status==='FAILED'?'Gián đoạn':'Chờ đồng bộ'}</small></div>)}</div><div className="last-sync"><span>Lần đồng bộ thành công</span><strong>{timeLabel(last??null)}</strong></div><Link className="text-link" href="/data-sources">Chi tiết nguồn dữ liệu <ArrowUpRight size={14}/></Link></aside>;
}
export function Recent({history}:{history:History[]}){const rows=history.flatMap(h=>h.points.map(p=>({s:h.series,p}))).sort((a,b)=>b.p.date.localeCompare(a.p.date)).slice(0,5);
 return <section className="panel"><div className="eyebrow"><Clock size={13}/> NHẬT KÝ GIÁ</div><h2>Ghi nhận gần đây</h2>{!rows.length&&<p className="message">Chưa có bản ghi trong kỳ.</p>}{rows.map(({s,p})=><div className="recent" key={s.id+p.date}><time>{dateLabel(p.date)}</time><div><strong>{s.variantName} · {s.regionName}</strong><small>{p.kind==='DAILY'?'Điểm lịch sử ngày':'Báo giá'} · {fieldName[fields(s)[0]]} · <a href={p.sourceUrl}>{s.attribution}</a></small></div><b>{number(p[fields(s)[0]])} <small>{unitName(s.unit)}</small></b></div>)}</section>;
}
