import Link from 'next/link';
import {ArrowDownRight,ArrowUpRight,Bean,Cherry,Flower2,Gem,Minus,Mountain} from 'lucide-react';
import { OutlookSummary } from './outlook';
import type {CommoditySlug,Overview,Outlook} from '@pulse/contracts';
import {dateLabel,fields,fieldName,labels,number,percent,priceText,quality,timeLabel,unitName} from '@/lib/market';
const icons={coffee:Bean,pepper:Cherry,durian:Flower2,gold:Gem};
export function CommodityIcon({slug}:{slug:CommoditySlug}){const Icon=icons[slug]??Mountain;return <span className={'commodity-icon '+slug}><Icon size={20}/></span>;}
function Spark({values}:{values:(number|null)[]}){
 const actual=values.filter((v):v is number=>v!==null);if(!actual.length)return null;
 const min=Math.min(...actual),max=Math.max(...actual);let path='',pen=false;
 const dots=values.map((v,i)=>{if(v===null){pen=false;return null;}const x=2+i*14,y=24-(v-min)/(max-min||1)*18;path+=(pen?'L':'M')+x+' '+y+' ';pen=true;return <circle key={i} cx={x} cy={y} r="1.6"/>;});
 return <svg className="spark" viewBox="0 0 90 30" role="img" aria-label="Diễn biến 7 ngày"><path d={path} fill="none" stroke="currentColor" strokeWidth="1.8"/>{dots}</svg>;
}
export function Cards({items,outlooks}:{items:Overview[];outlooks?:Record<number,Outlook|null>}){return <div className="cards">{items.map(({commodity:c,listing:s})=>{
 const q=s?.quote,field=s?fields(s)[0]:'price',change=s?.changes[field],state=s?.state??'unavailable';
 const Move=change?change.amount>0?ArrowUpRight:change.amount<0?ArrowDownRight:Minus:Minus;
 return <article className={'quote-card '+c.slug} key={c.slug}><div className="card-top"><CommodityIcon slug={c.slug}/><Link aria-label={'Chi tiết '+c.name} className="card-link" href={'/commodities/'+c.slug}><ArrowUpRight size={17}/></Link></div><h3><Link href={'/commodities/'+c.slug}>{c.name}</Link></h3><div className="descriptor">{s?s.variantName+' · '+s.regionName+' · '+s.providerName+(s.quoteKind==='BID_ASK'?' · Giá bán':''):(c.category==='metal'?'Kim loại quý':'Nông sản')}</div><div className="bigprice">{s?priceText(s):'—'} <small>{unitName(c.defaultUnit)}</small></div>{q&&<small className="quote-date">Ngày giá {dateLabel(q.date)}</small>}<div className="card-move">{change?<span className={change.amount>0?'up':change.amount<0?'down':'muted'} title={'So với '+dateLabel(change.previousDate)}><Move size={14}/>{percent(change.percent)} ({number(change.amount)} đ) · so với {dateLabel(change.previousDate)}</span>:<span className="muted">{q?fieldName[field]:'Chưa có dữ liệu'}</span>}{s&&<Spark values={s.spark.map(p=>p.value)}/>}</div>{outlooks&&s&&<OutlookSummary outlook={outlooks[s.id]??null}/>}<div className="card-foot"><span className={'dot '+state}/>{q?<span title={timeLabel(q.observedAt)}>{quality(q)??labels[state]} · {q.observedAt?timeLabel(q.observedAt):dateLabel(q.date)}</span>:<span>Chờ nguồn giá</span>}{s&&q&&<a href={q.sourceUrl}>{s.attribution}</a>}</div></article>;
})}</div>;}
