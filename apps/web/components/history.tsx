'use client';
import dynamic from 'next/dynamic';
import {useEffect,useState} from 'react';
import {ChartNoAxesCombined,ChevronDown} from 'lucide-react';
import { OutlookDetails } from './outlook';
import {Motion} from './motion';
import type {CommoditySlug,History,PriceFields,Outlook} from '@pulse/contracts';
import {api,dateLabel,fieldName,fields,names,number,shift,slugs,unitName} from '@/lib/market';
const Plot=dynamic(()=>import('./chart-plot'),{ssr:false,loading:()=> <div className="plot message">Đang dựng biểu đồ…</div>});
const periods=[['7N',7],['30N',30],['90N',90],['6T',180],['1Y',365]] as const;
function startFor(end:string,n:number){if(n!==180&&n!==365)return shift(end,1-n);const day=new Date(end);const d=day.getUTCDate();day.setUTCDate(1);day.setUTCMonth(day.getUTCMonth()-(n===180?6:12));const last=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,0)).getUTCDate();day.setUTCDate(Math.min(d,last));return shift(day.toISOString().slice(0,10),1);}
export function HistoryPanel({initial,date,fixed,fixedSeries,outlook,preferredSeries}:{initial:History[];date:string;fixed?:CommoditySlug;fixedSeries?:number;outlook?:Outlook|null;preferredSeries?:Partial<Record<CommoditySlug,number>>}){
 const [commodity,setCommodity]=useState<CommoditySlug>(fixed??initial.find(s=>s.points.length)?.series.commodity??'gold');
 const [period,setPeriod]=useState(30),[bounds,setBounds]=useState({start:shift(date,-29),end:date}),[draft,setDraft]=useState(bounds);
 const [response,setResponse]=useState<{key:string; data:History[]|null}>();
 const [attempt,retry]=useState(0),[selected,setSelected]=useState(0),[compare,setCompare]=useState(0),[field,setField]=useState<keyof PriceFields|'both'>('both');
 const defaultRange=bounds.start===shift(date,-29)&&bounds.end===date;
 const requestKey=[fixed,bounds.start,bounds.end,attempt].join('/');
 useEffect(()=>{
   if(defaultRange)return;
   const controller=new AbortController();
   const query=new URLSearchParams({startDate:bounds.start,endDate:bounds.end,limit:'100',...(fixed?{commodity:fixed}:{})});
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(8000)]);
   api<History[]>('prices/history?'+query,signal)
     .then(data=>{if(!controller.signal.aborted)setResponse({key:requestKey,data});})
     .catch(()=>{if(!controller.signal.aborted)setResponse({key:requestKey,data:null});});
   return ()=>controller.abort();
 },[defaultRange,bounds.start,bounds.end,fixed,requestKey]);
 const currentResponse=response?.key===requestKey?response:undefined;
 const status=defaultRange||currentResponse?.data?'ready':currentResponse?'error':'loading';
 const all=defaultRange?initial:currentResponse?.data??initial;
 const available=all.filter(h=>h.series.commodity===commodity),current=available.find(h=>h.series.id===(fixedSeries??(selected||preferredSeries?.[commodity])))??(fixedSeries?undefined:available[0]);
 const seriesId=current?.series.id;
 const [loaded,setLoaded]=useState<Outlook|null>(null);
 useEffect(()=>{
   if(outlook!==undefined || !seriesId || bounds.end!==date) return;
   const controller=new AbortController();
   api<Outlook>('prices/outlook?seriesId='+seriesId,controller.signal).then(o=>{if(!controller.signal.aborted)setLoaded(o);}).catch(()=>{if(!controller.signal.aborted)setLoaded(null);});
   return ()=>controller.abort();
 },[outlook,seriesId,bounds.end,date]);
 const currentOutlook=outlook===undefined?loaded:outlook;
 const assessment=currentOutlook?.seriesId===seriesId && bounds.end===date?currentOutlook:null;
 const alternatives=available.filter(h=>h.series.id!==current?.series.id && h.series.unit===current?.series.unit && h.series.quoteKind===current?.series.quoteKind && h.series.marketType===current?.series.marketType);
 const other=alternatives.find(h=>h.series.id===compare),keys=current?fields(current.series):[];
 const activeFields=field==='both'||!keys.includes(field)?keys:[field];
 const lines:{key:string;label:string;color:string}[]=[];const map=new Map<string,{date:string;[key:string]:string|number|null}>();
 for(let d=bounds.start;d<=bounds.end;d=shift(d,1))map.set(d,{date:d});
 [current,other].forEach((h)=>{if(!h)return;for(const key of activeFields){const id=h.series.id+'-'+key;
 lines.push({key:id,label:fieldName[key]+(other?' · '+h.series.variantName+' '+h.series.regionName:''),color:['#53cfa4','#e7b470','#7fabe7','#bf8dca'][lines.length%4]});
 for(const p of h.points){const row=map.get(p.date);if(row)row[id]=p[key];}}});
 const forecast=assessment?.interval && assessment.targetDate && assessment.baseDate && assessment.baseDate>=bounds.start && activeFields.includes(assessment.field)?assessment:null;
 if(forecast?.targetDate){
   for(let d=shift(date,1);d<=forecast.targetDate;d=shift(d,1))map.set(d,{date:d});
 }
 const plotRevision=[current?.series.id,other?.series.id,field,bounds.start,bounds.end].join('/');
 const rows=Array.from(map.values());const point=current?.points.at(-1),value=point?.[activeFields[0]];
 return <section className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow"><span className="mini-rule"/> LỊCH SỬ GIÁ</div><h2>Diễn biến giá</h2></div>{!fixed&&<label className="select-wrap"><select aria-label="Mặt hàng trên biểu đồ" value={commodity} onChange={e=>{setCommodity(e.target.value as CommoditySlug);setSelected(0);setCompare(0);}}>{slugs.map(s=><option key={s} value={s}>{names[s]}</option>)}</select><ChevronDown size={14}/></label>}</div>
 <div className="plot-head"><div><strong>{status==='ready'?number(value):'—'}</strong> <span>{current?unitName(current.series.unit):''}</span><p>{current?current.series.variantName+' · '+current.series.regionName+' · '+fieldName[activeFields[0]]:names[commodity]}</p></div><div className="periods">{periods.map(([label,n])=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(n);setBounds({start:startFor(date,n),end:date});}}>{label}</button>)}<button aria-pressed={period===0} onClick={()=>{setPeriod(0);setDraft(bounds);}}>Tùy chọn</button></div></div>
 {period===0&&<form className="custom-range" onSubmit={e=>{e.preventDefault();setBounds({...draft});}}><label>Từ <input required type="date" value={draft.start} max={draft.end} min={shift(draft.end||date,-730)} onChange={e=>setDraft({...draft,start:e.target.value})}/></label><label>Đến <input required type="date" value={draft.end} min={draft.start} max={date} onChange={e=>setDraft({...draft,end:e.target.value})}/></label><button className="btn">Áp dụng</button></form>}
 {(available.length>1||fixed)&&current&&<div className="filters">{!fixedSeries&&<label>Chuỗi giá <select value={current.series.id} onChange={e=>{setSelected(+e.target.value);setCompare(0);}}>{available.map(({series:s})=><option key={s.id} value={s.id}>{s.variantName} {s.grade} · {s.regionName} · {s.providerName} · {s.marketType}</option>)}</select></label>}{alternatives.length>0&&<label>So sánh <select value={other?.series.id??0} onChange={e=>setCompare(+e.target.value)}><option value={0}>Chọn chuỗi khác</option>{alternatives.map(({series:s})=><option key={s.id} value={s.id}>{s.variantName} · {s.regionName} · {s.providerName}</option>)}</select></label>}{keys.length>1&&<label>Loại giá <select value={field} onChange={e=>setField(e.target.value as typeof field)}><option value="both">Cả hai</option>{keys.map(k=><option key={k} value={k}>{fieldName[k]}</option>)}</select></label>}</div>}
 {status==='ready'&&current?.points.length?<Motion mode="update" revision={plotRevision}><Plot rows={rows} lines={lines} unit={unitName(current.series.unit)} today={bounds.end===date?date:undefined} outlook={forecast}/></Motion>:<div role="status" className="plot message"><ChartNoAxesCombined size={25}/>{status==='loading'?'Đang tải lịch sử…':status==='error'?'Không thể tải lịch sử.':'Chưa có lịch sử trong khoảng đã chọn.'}{status==='error'&&<button className="btn" onClick={()=>retry(n=>n+1)}>Thử lại</button>}</div>}
 <div className="chart-foot"><div className="legend">{lines.map(l=><span key={l.key}><i style={{background:l.color}}/>{l.label}</span>)}</div>{status==='ready'&&point&&current&&<a href={point.sourceUrl}>{current.series.attribution}</a>}<span>{dateLabel(bounds.start)} – {dateLabel(forecast?.targetDate??bounds.end)}</span></div>{status==='ready'&&assessment&&current&&<OutlookDetails outlook={assessment} unit={current.series.unit}/>}</section>;
}
