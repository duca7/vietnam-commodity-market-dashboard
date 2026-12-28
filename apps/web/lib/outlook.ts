import type { Outlook, Overview } from '@pulse/contracts';
import { api } from './market';

export async function loadOutlook(id: number): Promise<Outlook | null> {
  try {
    return await api<Outlook>('prices/outlook?seriesId=' + id);
  } catch {
    return null;
  }
}

export async function overviewOutlooks(items: Overview[]): Promise<Record<number, Outlook | null>> {
  const entries = await Promise.all(items.flatMap(({listing}) => listing
    ? [loadOutlook(listing.id).then(outlook => [listing.id, outlook] as const)] : []));
  return Object.fromEntries(entries);
}
