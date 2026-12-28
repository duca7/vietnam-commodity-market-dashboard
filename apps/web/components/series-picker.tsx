'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import type { Listing } from '@pulse/contracts';

export function SeriesPicker({ options, selected }: { options: Listing[]; selected: Listing }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const regional = options.filter(s => s.region === selected.region);
  const varieties = regional.filter(s => s.variety === selected.variety);
  function choose(s: Listing | undefined) {
    if (s) startTransition(() => router.replace('/commodities/' + s.commodity + '?seriesId=' + s.id, { scroll: false }));
  }
  return <fieldset className="filters series-picker" disabled={pending} aria-busy={pending}>
    <legend>Chuỗi giá đang xem</legend>
    <label>Địa bàn <select value={selected.region ?? ''} onChange={e => {
      const matches = options.filter(s => (s.region ?? '') === e.target.value);
      choose(matches.find(s => s.variety === selected.variety && s.provider === selected.provider) ??
        matches.find(s => s.variety === selected.variety) ?? matches[0]);
    }}>{Array.from(new Map(options.map(s => [s.region ?? '', s.regionName])), ([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <label>Giống <select value={selected.variety} onChange={e => {
      const matches = regional.filter(s => s.variety === e.target.value);
      choose(matches.find(s => s.provider === selected.provider) ?? matches[0]);
    }}>{Array.from(new Map(regional.map(s => [s.variety,s.variantName])), ([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <label>Nguồn <select value={selected.id} onChange={e => choose(varieties.find(s => s.id === Number(e.target.value)))}>
      {varieties.map(s => <option key={s.id} value={s.id}>{s.providerName}{varieties.filter(v=>v.provider===s.provider).length>1?' · '+[s.publisher,s.grade,s.marketType].filter(Boolean).join(' · '):''}</option>)}
    </select></label>
  </fieldset>;
}
