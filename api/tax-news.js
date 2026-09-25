// Fresh Indian tax and compliance headlines from Google News RSS.
// Headlines remain attributed and always link to the original publisher.

let cache = null;
let cachedAt = 0;
const CACHE_MS = 30 * 60 * 1000;
const FEED_URL = 'https://news.google.com/rss/search?q=%28income+tax+OR+GST+OR+CBDT+OR+MCA%29+India+when%3A7d&hl=en-IN&gl=IN&ceid=IN%3Aen';

const FALLBACK = [
  {
    id: 'income-tax-latest',
    source: 'Income Tax Department',
    source_url: 'https://www.incometax.gov.in',
    headline: 'Latest income-tax news, circulars and taxpayer campaigns',
    link: 'https://www.incometax.gov.in/iec/foportal/latest-news',
    published_at: null,
    tag: 'OFFICIAL UPDATE'
  },
  {
    id: 'gst-latest',
    source: 'GST Council',
    source_url: 'https://gstcouncil.gov.in',
    headline: 'Latest GST Council updates, notifications and press releases',
    link: 'https://gstcouncil.gov.in/news-and-updates',
    published_at: null,
    tag: 'GST UPDATE'
  }
];

const decode = value => String(value || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#8211;|&#x2013;/g, '–')
  .replace(/&#8212;|&#x2014;/g, '—').replace(/&#(d+);/g, (_, code) => String.fromCharCode(Number(code)))
  .replace(/<[^>]*>/g, '').trim();

function tag(item, name) {
  return decode(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'))?.[1]);
}

function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match, index) => {
    const item = match[1];
    const sourceMatch = item.match(/<source(?:\s+url="([^"]+)")?>([\s\S]*?)<\/source>/i);
    const rawTitle = tag(item, 'title');
    const source = decode(sourceMatch?.[2]) || rawTitle.split(' - ').pop() || 'Tax news';
    const headline = rawTitle.endsWith(` - ${source}`) ? rawTitle.slice(0, -(source.length + 3)).trim() : rawTitle;
    const link = tag(item, 'link');
    const published = tag(item, 'pubDate');
    if (!headline || !/^https:\/\//i.test(link)) return null;
    let sourceUrl = decode(sourceMatch?.[1]);
    try { sourceUrl = new URL(sourceUrl || link).origin; } catch { sourceUrl = ''; }
    return {
      id: tag(item, 'guid') || `${Date.now()}-${index}`,
      source,
      source_url: sourceUrl,
      headline,
      link,
      published_at: Number.isNaN(Date.parse(published)) ? null : new Date(published).toISOString(),
      tag: /\bGST\b/i.test(headline) ? 'GST' : /\bMCA\b|company|corporate/i.test(headline) ? 'CORPORATE' : 'DIRECT TAX'
    };
  }).filter(Boolean).filter((item, index, list) => list.findIndex(other => other.headline === item.headline) === index).slice(0, 8);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const now = Date.now();
  if (cache && now - cachedAt < CACHE_MS && req.query?.refresh !== 'true') {
    return res.status(200).json({ success: true, source: 'cache', updated_at: new Date(cachedAt).toISOString(), news: cache });
  }

  try {
    const response = await fetch(FEED_URL, { headers: { 'User-Agent': 'vFINFIT Tax News/1.0 (+https://www.vfinfit.com)' }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`News feed returned ${response.status}`);
    const items = parseFeed(await response.text());
    if (!items.length) throw new Error('News feed returned no usable articles');
    cache = items;
    cachedAt = now;
    return res.status(200).json({ success: true, source: 'Google News RSS', updated_at: new Date(now).toISOString(), news: items });
  } catch (error) {
    const news = cache || FALLBACK;
    return res.status(200).json({ success: true, source: cache ? 'stale cache' : 'official sources', updated_at: new Date(cachedAt || now).toISOString(), news });
  }
}
