import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { fetchWorkbook, getSheetRows } from '@/lib/sheet';

const SHEET_NAME = 'Articles';

export const dynamic = 'force-dynamic';

function normalizeArticleDate(value: unknown): { label: string; iso: string } {
  let date: Date | undefined;
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) date = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
  } else if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value.trim());
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date || Number.isNaN(date.getTime())) return { label: '', iso: '' };
  return {
    label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    iso: date.toISOString().slice(0, 10),
  };
}

function normalizeMediaUrl(value: unknown) {
  const url = String(value ?? '').trim();
  try {
    const parsed = new URL(url.startsWith('//') ? `https:${url}` : url);
    if (['http:', 'https:'].includes(parsed.protocol) && parsed.hostname === 'tuwin-portfolio.vercel.app') {
      return `https://tuwinh.com${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Relative links already resolve on the current site.
  }
  return url;
}

export async function GET() {
  let workbook;
  try {
    workbook = await fetchWorkbook();
  } catch {
    return NextResponse.json({ error: 'Failed to fetch media sheet' }, { status: 502 });
  }

  const rows = getSheetRows(workbook, SHEET_NAME);

  const items = rows
    .map((row, index) => {
      const date = normalizeArticleDate(row.date);
      return {
        id: `media-${index}`,
        category: String(row.category ?? '').trim(),
        source: String(row.source ?? '').trim(),
        date: date.label,
        publishedAt: date.iso,
        title: String(row.title ?? '').trim(),
        description: String(row.description ?? '').trim(),
        linkText: String(row.link_text ?? '').trim(),
        url: normalizeMediaUrl(row.url),
        imageUrl: normalizeMediaUrl(row.url).replace(/^https?:\/\/tuwinh\.com/, '').split(/[?#]/)[0] === '/reports/fitsair-bangladesh-2027.html'
          ? 'https://tuwinh.com/news/fitsair-partnership-share.jpg'
          : normalizeMediaUrl(row.image_url),
        pageUrl: String(row.article_slug ?? '').trim() ? `/media/newspaper/${encodeURIComponent(String(row.article_slug).trim())}` : '',
      };
    })
    .filter((item) => item.title && item.url)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return NextResponse.json(items);
}
