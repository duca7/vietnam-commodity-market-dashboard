import { z } from 'zod';
import { blanks, day, getJson, type Feed, type PriceProvider } from './common';

const datasets = {
  coffee: 'vn.gia.nong-san-thuc-pham.gia-ca-phe-viet-nam',
  pepper: 'vn.gia.nong-san-thuc-pham.gia-ho-tieu-viet-nam',
};
type Crop = keyof typeof datasets;

const regions = new Map([
  ['Đắk Lắk', 'dak-lak'], ['Đắk Nông', 'dak-nong'], ['Đắk Nông (tỉnh cũ)', 'dak-nong'],
  ['Lâm Đồng (Đắk Nông cũ)', 'dak-nong'], ['Lâm Đồng', 'lam-dong'], ['Gia Lai', 'gia-lai'],
  ['Bình Phước', 'binh-phuoc'], ['Đồng Nai', 'dong-nai'], ['Bà Rịa - Vũng Tàu', 'ba-ria-vung-tau'],
]);

const snapshot = z.object({
  spec: z.literal('bop.dataset/1'),
  canonicalId: z.string(),
  data: z.object({ records: z.array(z.unknown()) }),
});
const purchase = z.object({
  name: z.string(), geography: z.string(), market: z.enum(['Nội địa', 'Trong nước']),
  metric: z.enum(['Giá thu mua', 'Giá thu mua tiêu xô']), unit: z.enum(['đồng/kg', 'VND/kg']),
  currency: z.literal('VND'), value: z.number().positive(), observation_date: day,
  source_url: z.url({ protocol: /^https?$/ }), source_timestamp: z.string().nullish(),
});

export function readBop(raw: unknown, crop: Crop): Feed[] {
  const dataset = snapshot.parse(raw);
  if (dataset.canonicalId !== datasets[crop]) throw new Error('UNMAPPED_SERIES');
  const feeds: Feed[] = [];
  for (const record of dataset.data.records) {
    const parsed = purchase.safeParse(record);
    if (!parsed.success) continue;
    const row = parsed.data;
    const region = regions.get(row.geography);
    const matchesCrop = crop === 'coffee'
      ? ['Cà phê Robusta', 'Cà phê Robusta nhân xô'].includes(row.name) && row.metric === 'Giá thu mua'
      : row.name === 'Hồ tiêu' || row.name === 'Hồ tiêu ' + row.geography;
    if (!region || !matchesCrop) continue;
    const publisher = new URL(row.source_url).hostname;
    const timestamp = row.source_timestamp?.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(:\d{2})?$/);
    const observedAt = timestamp ? timestamp[1] + 'T' + timestamp[2] + (timestamp[3] ?? ':00') + '+07:00' : null;
    feeds.push({
      key: JSON.stringify([crop, region, publisher, row.metric, row.name.replace(' ' + row.geography, '')]),
      variant: crop === 'coffee' ? 'robusta' : 'unspecified',
      region, scope: 'REGION', publisher, market: 'thu_mua', unit: 'VND_KG', quoteKind: 'POINT',
      records: [{ ...blanks, kind: 'OBSERVATION', key: row.observation_date, date: row.observation_date,
        observedAt, quality: 'REPORTED', price: row.value, sourceUrl: row.source_url }],
    });
  }
  return feeds;
}

export class BopProvider implements PriceProvider {
  slug = 'bop';
  enabled = true;
  detail = 'Giá thu mua cà phê Robusta và hồ tiêu theo tỉnh';
  constructor(public commodity: Crop) {}
  async fetchLatest() {
    const url = 'https://data.bop.ink/api/v1/datasets/' + datasets[this.commodity] + '.json';
    return readBop(await getJson(url, {}), this.commodity);
  }
}
