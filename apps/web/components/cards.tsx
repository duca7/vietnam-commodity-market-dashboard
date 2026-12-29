import Link from 'next/link';
import { QuotePrice } from './quote-price';
import {ArrowDownRight,ArrowUpRight,Bean,Cherry,Flower2,Gem,Minus,Mountain} from 'lucide-react';
import { OutlookSummary } from './outlook';
import type {CommoditySlug,Overview,Outlook} from '@pulse/contracts';
import {dateLabel,fields,labels,number,percent,priceText,quality,timeLabel,unitName} from '@/lib/market';
const icons={coffee:Bean,pepper:Cherry,durian:Flower2,gold:Gem};
export function CommodityIcon({slug}:{slug:CommoditySlug}){const Icon=icons[slug]??Mountain;return <span className={'commodity-icon '+slug}><Icon size={20}/></span>;}
function Spark({values}:{values:(number|null)[]}){
 const actual=values.filter((v):v is number=>v!==null);if(!actual.length)return null;
 const min=Math.min(...actual),max=Math.max(...actual);let path='',pen=false;
 const dots=values.map((v,i)=>{if(v===null){pen=false;return null;}const x=2+i*14,y=24-(v-min)/(max-min||1)*18;path+=(pen?'L':'M')+x+' '+y+' ';pen=true;return <circle key={i} cx={x} cy={y} r="1.6"/>;});
 return <svg className="spark" viewBox="0 0 90 30" role="img" aria-label="Diễn biến 7 ngày"><path d={path} fill="none" stroke="currentColor" strokeWidth="1.8"/>{dots}</svg>;
}
export function Cards({items,outlooks}:{items:Overview[];outlooks?:Record<number,Outlook|null>}) {
 return <div className="cards">{items.map(({commodity:c,listing:s})=>{
   const q=s?.quote, field=s?fields(s)[0]:'price', change=s?.changes[field];
   const state=s?.state??'unavailable';
   const Move=change && change.amount>0?ArrowUpRight:change && change.amount<0?ArrowDownRight:Minus;
   return <article className={'quote-card '+c.slug} key={c.slug} data-enter>
     <h3 className="quote-heading"><Link className="quote-heading-link" href={'/commodities/'+c.slug}>
       <CommodityIcon slug={c.slug}/><span>{c.name}</span><ArrowUpRight className="card-link" size={19} aria-hidden="true"/>
     </Link></h3>
     <div className="descriptor">{s?[s.variantName,s.regionName,s.providerName,s.quoteKind==='BID_ASK'?'Giá bán':null].filter(Boolean).join(' · '):(c.category==='metal'?'Kim loại quý':'Nông sản')}</div>
     <QuotePrice value={s?priceText(s):'—'} unit={unitName(c.defaultUnit)} date={q?.date}/>
     <div className="card-move">
       {change?<span className={change.amount>0?'up':change.amount<0?'down':'muted'}><Move size={15} aria-hidden="true"/>
         {percent(change.percent)} ({number(change.amount)} đ) · so với {dateLabel(change.previousDate)}</span>:
         <span className="muted">{q?'Chưa đủ dữ liệu so sánh':'Chưa có dữ liệu'}</span>}
       {s&&<Spark values={s.spark.map(p=>p.value)}/>}
     </div>
     {outlooks&&s&&<OutlookSummary outlook={outlooks[s.id]??null}/>}
     <div className="card-foot"><span className={'dot '+state}/>
       <span title={q?timeLabel(q.observedAt):undefined}>{q?(quality(q)??labels[state]):'Chờ nguồn giá'}</span>
       {s&&q&&<a href={q.sourceUrl}>{s.attribution}</a>}
     </div>
   </article>;
 })}</div>;
}
