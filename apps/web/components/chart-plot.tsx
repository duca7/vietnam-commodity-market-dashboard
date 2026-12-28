'use client';
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Outlook } from '@pulse/contracts';
import { dateLabel, number } from '@/lib/market';

interface ChartProps {
  rows: { date: string; [key: string]: number | string | null }[];
  lines: { key: string; label: string; color: string }[];
  unit: string;
  today?: string;
  outlook?: Outlook | null;
}

export default function ChartPlot({ rows, lines, unit, today, outlook }: ChartProps) {
  const band = outlook?.interval;
  const target = outlook?.targetDate;
  const description = band && target
    ? `, khoảng dự kiến ${number(band.low)} đến ${number(band.high)} vào ${dateLabel(target)}` : '';
  return <div className="plot" role="img" aria-label={'Biểu đồ lịch sử giá theo ngày, đơn vị ' + unit + description}>
    <ResponsiveContainer width="100%" height="100%" minWidth={1}>
      <LineChart data={rows} margin={{top:22,right:20,bottom:3,left:0}}>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5"/>
        <XAxis dataKey="date" tickFormatter={s=>dateLabel(s).slice(0,5)} minTickGap={38} tickMargin={10}
          tick={{fill:'var(--muted)',fontSize:11}} axisLine={false} tickLine={false}/>
        <YAxis width={54} domain={band ? ([min,max])=>[Math.min(min,band.low),Math.max(max,band.high)] : ['auto','auto']}
          tickFormatter={n=>Intl.NumberFormat('vi-VN',{notation:'compact'}).format(n)}
          tick={{fill:'var(--muted)',fontSize:11}} tickLine={false} axisLine={false}/>
        <Tooltip labelFormatter={s=>dateLabel(String(s))} formatter={(n,name)=>[number(Number(n))+' '+unit,name]}
          contentStyle={{background:'var(--panel)',border:'1px solid var(--line)',borderRadius:8,color:'var(--text)'}}
          labelStyle={{color:'var(--muted)'}}/>
        {today && <ReferenceLine x={today} stroke="var(--quiet)" strokeDasharray="3 4"
          label={{value:'Hôm nay',position:'insideTopLeft',fontSize:10,fill:'var(--muted)'}}/>}
        {band && target && <ReferenceLine segment={[{x:target,y:band.low},{x:target,y:band.high}]} stroke="var(--gold)" strokeWidth={4}/>}
        {band && target && [...new Set([band.low,band.high])].map(y=>
          <ReferenceDot key={y} x={target} y={y} r={3} stroke="var(--gold)" fill="var(--gold)"/>)}
        {lines.map(l=><Line key={l.key} name={l.label} dataKey={l.key} type="linear" stroke={l.color}
          strokeWidth={2.1} dot={rows.filter(row=>row[l.key]!=null).length<=7?{r:2}:false}
          activeDot={{r:4}} connectNulls={false} isAnimationActive={false}/>)}
      </LineChart>
    </ResponsiveContainer>
  </div>;
}
