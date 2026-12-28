import { z } from 'zod';
import { blanks, getJson, marketDate, type Feed, type PriceProvider } from './common';

const series = {
  coffee: [
    { product: 'ca-phe', region: 'dak-lak', variant: 'unspecified' },
    { product: 'ca-phe-arabica', region: 'lam-dong', variant: 'arabica' },
  ],
  pepper: [{ product: 'ho-tieu', region: 'dak-lak', variant: 'unspecified' }],
  durian: [
    { product: 'sau-rieng', region: 'dak-lak', variant: 'ri6' },
    { product: 'sau-rieng-thai', region: 'dak-lak', variant: 'monthong' },
  ],
};
type Crop = keyof typeof series;
type Scope = (typeof series)[Crop][number];

const prices = z.object({
  data: z.array(z.object({
    product: z.object({ slug: z.string() }),
    province: z.object({ slug: z.string() }),
    priceType: z.literal('thu_mua'), currency: z.literal('VND'), unit: z.literal('đ/kg'),
    value: z.number().positive(), recordedAt: z.iso.datetime({ offset: true }),
    confidence: z.string(), source: z.object({ name: z.string().min(1), type: z.string() }),
  })),
});

export function readNongsan(raw: unknown, scope: Scope): Feed[] {
  return prices.parse(raw).data.map(row => {
    if (row.product.slug !== scope.product || row.province.slug !== scope.region) throw new Error('UNMAPPED_SERIES');
    const observedAt = new Date(row.recordedAt);
    const reported = ['auto', 'verified'].includes(row.confidence) && row.source.type !== 'computed';
    const quality = row.source.name === 'Giá tham chiếu khu vực' ? 'REFERENCE' : reported ? 'REPORTED' : 'ESTIMATED';
    const category = scope.product.startsWith('sau-rieng') ? 'trai-cay' : 'cay-cong-nghiep';
    return {
      key: JSON.stringify([scope.product, scope.region, row.priceType, row.source.name]),
      variant: scope.variant, region: scope.region, scope: 'REGION', publisher: row.source.name,
      market: row.priceType, unit: 'VND_KG', quoteKind: 'POINT',
      records: [{ ...blanks, price: row.value, kind: 'OBSERVATION', key: observedAt.toISOString(),
        date: marketDate(observedAt), observedAt: observedAt.toISOString(), quality,
        sourceUrl: ['https://nongsan360.com', category, scope.product, scope.region].join('/') }],
    };
  });
}

export class NongsanProvider implements PriceProvider {
  slug = 'nongsan360';
  constructor(public commodity: Crop) {}
  get enabled() { return Boolean(process.env.NONGSAN360_API_KEY?.trim()); }
  get detail() { return this.enabled ? 'Giá thu mua tại Đắk Lắk và Arabica tại Lâm Đồng' : 'Chờ API key'; }
  async fetchLatest() {
    const feeds: Feed[] = [];
    for (const scope of series[this.commodity]) {
      const raw = await getJson('https://nongsan360.com/api/v1/prices',
        { product: scope.product, province: scope.region, type: 'thu_mua' }, process.env.NONGSAN360_API_KEY);
      feeds.push(...readNongsan(raw, scope));
    }
    return feeds;
  }
}
