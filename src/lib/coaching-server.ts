import { fetchWorkbook, getSheetRows } from '@/lib/sheet';
import { defaultCoaching, parseCoachingSettings } from '@/lib/coaching';

export async function getCoachingSettings() {
  const workbook = await fetchWorkbook();
  const row = getSheetRows(workbook, 'WebsiteSections').filter(r => r.Section === 'Coaching').at(-1);
  if (!row) return defaultCoaching;
  const data = parseCoachingSettings(JSON.parse(String(row.Value)));
  if (!data) throw new Error('Invalid coaching rates');
  return data;
}
