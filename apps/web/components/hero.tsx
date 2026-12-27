'use client';
import {useEffect,useRef} from 'react';
import {CalendarDays,RadioTower} from 'lucide-react';
import {dateLabel} from '@/lib/market';
export function Hero({date,count}:{date:string;count:number}){
 const mount=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   const host=mount.current;
   if(!host||!window.matchMedia('(min-width: 800px) and (prefers-reduced-motion: no-preference)').matches)return;
   let disposed=false;let cleanup:(()=>void)|undefined;
   void import('./terrain').then(({draw})=>{if(!disposed&&host)cleanup=draw(host);}).catch(()=>{});
   return ()=>{disposed=true;cleanup?.();};
 },[]);
 return <section className="hero"><div className="terrain" ref={mount} aria-hidden="true"/><div className="hero-copy"><div className="hero-meta"><span className="hero-rule"/> MARKET PULSE <span>/</span> VIỆT NAM</div><h1>Thị trường hàng hóa<span> Việt Nam</span></h1><p>Theo dõi giá nông sản và vàng, so sánh vùng và nhìn lại biến động theo ngày.</p><div className="hero-facts"><span><CalendarDays size={14}/>{dateLabel(date)}</span><i/><span><RadioTower size={15}/>{count} mặt hàng có báo giá</span></div></div></section>;
}
