'use client';
import { useEffect, useRef } from 'react';
import { dateLabel } from '@/lib/market';

export function QuotePrice({ value, unit, date }: { value: string; unit: string; date?: string }) {
  const block = useRef<HTMLDivElement>(null);
  const revision = value + '/' + (date ?? '');
  const previous = useRef(revision);
  useEffect(() => {
    if (previous.current === revision) return;
    previous.current = revision;
    const node = block.current;
    node?.classList.add('price-changed');
    return () => node?.classList.remove('price-changed');
  }, [revision]);

  return <div key={revision} ref={block} className="price-block">
    <div className="bigprice">{value} <small>{unit}</small></div>
    {date && <time className="quote-date" dateTime={date}>Ngày giá {dateLabel(date)}</time>}
  </div>;
}
