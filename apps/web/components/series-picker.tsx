'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useOptimistic, useState, useTransition } from 'react';
import type { Listing } from '@pulse/contracts';

export function SeriesPicker({ options, selected }: { options: Listing[]; selected: Listing }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [requested, setRequested] = useOptimistic(selected);
  const [slowId, setSlowId] = useState<number>();
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSlowId(requested.id), 200);
    return () => { window.clearTimeout(timer); setSlowId(undefined); };
  }, [pending, requested.id]);
  const regional = options.filter(s => s.region === requested.region);
  const varieties = regional.filter(s => s.variety === requested.variety);
  function choose(s: Listing | undefined) {
    if (!s) return;
    startTransition(() => {
      setRequested(s);
      router.replace('/commodities/' + s.commodity + '?seriesId=' + s.id, { scroll: false });
    });
  }
  return <fieldset className="filters series-picker">
    <legend>Chuỗi giá đang xem</legend>
    <label>Địa bàn <select value={requested.region ?? ''} onChange={e => {
      const matches = options.filter(s => (s.region ?? '') === e.target.value);
      choose(matches.find(s => s.variety === requested.variety && s.provider === requested.provider) ??
        matches.find(s => s.variety === requested.variety) ?? matches[0]);
    }}>{Array.from(new Map(options.map(s => [s.region ?? '', s.regionName])), ([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <label>Giống <select value={requested.variety} onChange={e => {
      const matches = regional.filter(s => s.variety === e.target.value);
      choose(matches.find(s => s.provider === requested.provider) ?? matches[0]);
    }}>{Array.from(new Map(regional.map(s => [s.variety,s.variantName])), ([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <label>Nguồn <select value={requested.id} onChange={e => choose(varieties.find(s => s.id === Number(e.target.value)))}>
      {varieties.map(s => <option key={s.id} value={s.id}>{s.providerName}{varieties.filter(v=>v.provider===s.provider).length>1?' · '+[s.publisher,s.grade,s.marketType].filter(Boolean).join(' · '):''}</option>)}
    </select></label>
    <span role="status" className="series-status">{pending && slowId===requested.id
      ? 'Đang tải ' + [requested.variantName,requested.regionName,requested.providerName].join(' · ') + '…' : ''}</span>
  </fieldset>;
}
