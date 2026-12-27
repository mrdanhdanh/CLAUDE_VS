import crypto from 'node:crypto';

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function hashHex(value, length = 12) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, length);
}

export function normalizeWhitespace(value) {
  return String(value || '').replace(/\u00a0/g, ' ').replace(/[ \t\f\r]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

export function stripHtml(value) {
  return normalizeWhitespace(
    String(value || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  );
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function truncateText(value, max = 220) {
  const text = normalizeWhitespace(value);
  if (text.length <= max) return text;
  const slice = text.slice(0, max + 1);
  // Prefer a sentence boundary in the last third, otherwise a word boundary.
  const sentence = slice.search(/[.!?。！？…](?=\s|$)[^.!?。！？…]*$/);
  if (sentence > max * 0.55) return slice.slice(0, sentence + 1).trim();
  const cut = slice.lastIndexOf(' ');
  return `${slice.slice(0, cut > max * 0.6 ? cut : max).trim()}…`;
}

export function canonicalUrl(raw, base) {
  try {
    const url = new URL(raw, base);
    if (!/^https?:$/.test(url.protocol)) return String(raw || '');
    url.hash = '';
    const drop = [];
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_cid|mc_eid|igshid|ref|ref_src|source|cmpid|smid|partner|share)/i.test(key)) drop.push(key);
    }
    for (const key of drop) url.searchParams.delete(key);
    url.hostname = url.hostname.toLowerCase();
    url.protocol = 'https:';
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
    if (!url.search) url.search = '';
    return url.toString().replace(/\/$/, url.pathname === '/' ? '/' : '');
  } catch {
    return String(raw || '').trim();
  }
}

export function titleKey(title) {
  return String(title || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, '')
    .slice(0, 140);
}

export function toIsoDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function formatDateTimeVi(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.hour}:${map.minute} ${map.day}/${map.month}/${map.year}`;
}

export const pLimit = (concurrency) => {
  let active = 0;
  const queue = [];
  const next = () => {
    if (active >= concurrency || queue.length === 0) return;
    active += 1;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => {
        active -= 1;
        next();
      });
  };
  return (fn) =>
    new Promise((resolve, reject) => {
      queue.push({ fn, resolve, reject });
      next();
    });
};

function detectCharset(contentType, buffer) {
  const fromHeader = /charset=["']?\s*([\w.:-]+)/i.exec(contentType || '')?.[1];
  if (fromHeader) return fromHeader.toLowerCase();
  const head = buffer.subarray(0, 4096).toString('latin1');
  const fromXml = /<\?xml[^>]*encoding=["']([\w.:-]+)["']/i.exec(head)?.[1];
  if (fromXml) return fromXml.toLowerCase();
  const fromMeta = /<meta[^>]+charset=["']?\s*([\w.:-]+)/i.exec(head)?.[1]
    || /<meta[^>]+content=["'][^"']*charset=([\w.:-]+)/i.exec(head)?.[1];
  return (fromMeta || 'utf-8').toLowerCase();
}

function normalizeCharset(label) {
  const value = String(label || 'utf-8').toLowerCase();
  if (value === 'gb2312' || value === 'gb_2312-80' || value === 'x-gbk') return 'gbk';
  if (value === 'ks_c_5601-1987' || value === 'windows-949' || value === 'cp949') return 'euc-kr';
  if (value === 'shift-jis' || value === 'x-sjis' || value === 'windows-31j') return 'shift_jis';
  return value;
}

export function decodeBuffer(buffer, contentType = '') {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.subarray(3).toString('utf8');
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    try { return new TextDecoder('utf-16le').decode(buffer); } catch { /* ignore */ }
  }
  const charset = normalizeCharset(detectCharset(contentType, buffer));
  if (charset === 'utf-8' || charset === 'utf8') return buffer.toString('utf8');
  try {
    return new TextDecoder(charset, { fatal: false }).decode(buffer);
  } catch {
    return buffer.toString('utf8');
  }
}

export class HttpError extends Error {
  constructor(status, url, message) {
    super(message || `HTTP ${status} for ${url}`);
    this.name = 'HttpError';
    this.status = status;
    this.url = url;
  }
}

/**
 * Fetch a URL with timeout, buffer decoding and selective retries.
 * 429/5xx/network errors are retried; 403/404 fail fast.
 */
export async function fetchText(url, options = {}) {
  const {
    timeout = 20000,
    retries = 1,
    headers = {},
    accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    method = 'GET',
    body,
  } = options;
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        method,
        body,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': USER_AGENT,
          Accept: accept,
          'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8,ja;q=0.7,ko;q=0.6,zh-CN;q=0.5,zh;q=0.4,de;q=0.3,fr;q=0.3,es;q=0.3,it;q=0.3',
          ...headers,
        },
      });
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!response.ok) {
        const error = new HttpError(response.status, url);
        error.retryAfter = Number(response.headers.get('retry-after')) || 0;
        throw error;
      }
      const contentType = response.headers.get('content-type') || '';
      return {
        text: decodeBuffer(buffer, contentType),
        buffer,
        contentType,
        status: response.status,
        finalUrl: response.url || url,
      };
    } catch (error) {
      lastError = error;
      const retryable = error.name === 'AbortError'
        || error.name === 'TypeError'
        || (error instanceof HttpError && (error.status === 429 || error.status >= 500));
      if (attempt >= retries || !retryable) break;
      const wait = error.retryAfter ? error.retryAfter * 1000 : 700 * (attempt + 1) + Math.floor(Math.random() * 250);
      await sleep(wait);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
