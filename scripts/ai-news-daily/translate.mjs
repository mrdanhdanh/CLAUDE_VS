import * as cheerio from 'cheerio';
import { pLimit, sleep, stripHtml, normalizeWhitespace, escapeHtml } from './lib.mjs';
import { sanitizeTranslatedFragment } from './extract.mjs';
import { LANG_NAMES } from './sources.mjs';

const BLOCK_SELECTOR = 'p, h2, h3, h4, li, blockquote, figcaption, th, td, div';
const BLOCKISH_DESCENDANT = 'p, h2, h3, h4, li, blockquote, figcaption, th, td, ul, ol, table, figure, pre, div';

function hasTranslatableLetters(text) {
  return /[\p{L}]/u.test(text) && !/^(?:https?:\/\/|www\.|@)\S+$/i.test(text);
}

function toPlainTextFromFragment(html) {
  const $ = cheerio.load(`<div id="plain-root">${html || ''}</div>`);
  $('#plain-root script, #plain-root style').remove();
  return normalizeWhitespace($('#plain-root').text());
}

function splitPlainText(text, limit = 1400) {
  if (text.length <= limit) return [text];
  const pieces = [];
  let rest = text;
  while (rest.length > limit) {
    const window = rest.slice(0, limit);
    let cut = Math.max(window.lastIndexOf('. '), window.lastIndexOf('。'), window.lastIndexOf('! '), window.lastIndexOf('? '), window.lastIndexOf('！'), window.lastIndexOf('？'));
    if (cut < limit * 0.4) cut = window.lastIndexOf(' ');
    if (cut < limit * 0.2) cut = limit;
    else cut += 1;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces.filter(Boolean);
}

class GoogleTranslator {
  constructor({ log = () => {}, concurrency = 4 } = {}) {
    this.name = 'Google Translate (miễn phí)';
    this.log = log;
    this.limit = pLimit(concurrency);
    this.cache = new Map();
  }

  async requestChunk(text) {
    const cacheKey = `auto|${text}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);
    let lastError;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&q=${encodeURIComponent(text)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        try {
          const response = await fetch(url, {
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' },
          });
          if (!response.ok) throw new Error(`translate HTTP ${response.status}`);
          const data = await response.json();
          const translated = Array.isArray(data?.[0]) ? data[0].map((seg) => seg?.[0] || '').join('') : '';
          if (!translated.trim()) throw new Error('empty translation response');
          this.cache.set(cacheKey, translated);
          return translated;
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        lastError = error;
        if (attempt < 3) await sleep(500 * 2 ** attempt + Math.floor(Math.random() * 200));
      }
    }
    throw lastError;
  }

  async translateHtml(fragment) {
    const textLength = stripHtml(fragment).length;
    if (textLength === 0) return fragment;
    if (fragment.length > 4200) {
      // Very long leaf blocks are rare. Keep meaning at the cost of inline tags.
      const plain = stripHtml(fragment);
      const parts = splitPlainText(plain, 1400);
      const chunks = await Promise.all(parts.map((part) => this.limit(() => this.requestChunk(part))));
      return chunks.join(' ');
    }
    return this.limit(() => this.requestChunk(fragment));
  }

  async translateBlocks(blocks) {
    return Promise.all(blocks.map((block) => this.translateHtml(block)));
  }
}

class LlmTranslator {
  constructor({ apiKey, baseUrl, model, log = () => {} }) {
    this.name = `LLM (${model})`;
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.model = model;
    this.log = log;
    this.fallback = new GoogleTranslator({ log });
  }

  async callLlm(fragments, langName) {
    const system = [
      'You are a senior Vietnamese newspaper editor and professional translator.',
      `Translate each HTML fragment from ${langName} into natural, accurate, journalistic Vietnamese.`,
      'Rules:',
      '1. Return ONLY valid JSON of the shape {"translations":["...", "..."]} with exactly the same number and order as the input array.',
      '2. Keep every HTML tag and attribute exactly as given (links, strong, em, etc.). Translate only human-readable text.',
      '3. Preserve numbers, dates, product names, company names, people names and citations. Do not add explanations or commentary.',
      '4. Do not translate code inside <code> tags.',
      '5. If a fragment is empty, return an empty string for that slot.',
      'Do not wrap the JSON in markdown fences.',
    ].join('\n');
    const user = JSON.stringify({ sourceLanguage: langName, fragments });
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 90000);
        try {
          const response = await fetch(`${this.baseUrl}/chat/completions`, {
            method: 'POST',
            signal: controller.signal,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
              model: this.model,
              temperature: 0.2,
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
              ],
            }),
          });
          if (!response.ok) throw new Error(`LLM HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
          const data = await response.json();
          const content = data?.choices?.[0]?.message?.content || '';
          const jsonText = String(content).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
          const start = jsonText.indexOf('{');
          const end = jsonText.lastIndexOf('}');
          const parsed = JSON.parse(start >= 0 && end > start ? jsonText.slice(start, end + 1) : jsonText);
          if (!Array.isArray(parsed.translations) || parsed.translations.length !== fragments.length) {
            throw new Error('LLM returned a mismatched translations array');
          }
          return parsed.translations.map((item) => String(item ?? ''));
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        lastError = error;
        if (attempt === 0) await sleep(700);
      }
    }
    throw lastError;
  }

  async translateBlocks(blocks, langName = 'the source language') {
    const output = new Array(blocks.length).fill('');
    const batches = [];
    let current = [];
    let currentChars = 0;
    for (let i = 0; i < blocks.length; i += 1) {
      const length = blocks[i].length;
      const isCodeOnly = /^<code[\s\S]*<\/code>$/i.test(blocks[i].trim());
      if (isCodeOnly) { output[i] = blocks[i]; continue; }
      if (current.length >= 6 || currentChars + length > 6500) {
        batches.push({ start: i - current.length, items: current });
        current = [];
        currentChars = 0;
      }
      current.push({ index: i, html: blocks[i] });
      currentChars += length;
    }
    if (current.length) batches.push({ start: blocks.length - current.length, items: current });

    for (const batch of batches) {
      try {
        const translated = await this.callLlm(batch.items.map((entry) => entry.html), langName);
        batch.items.forEach((entry, idx) => { output[entry.index] = translated[idx] || ''; });
      } catch (error) {
        this.log(`    LLM batch failed, falling back to Google: ${error.message}`);
        const fallback = await this.fallback.translateBlocks(batch.items.map((entry) => entry.html));
        batch.items.forEach((entry, idx) => { output[entry.index] = fallback[idx] || ''; });
      }
    }
    return output;
  }

  async translateHtml(fragment, langName) {
    const [result] = await this.translateBlocks([fragment], langName);
    return result || fragment;
  }
}

export function createTranslator(env = process.env, log = () => {}) {
  const apiKey = env.AI_NEWS_LLM_API_KEY || env.OPENAI_API_KEY || env.GEMINI_API_KEY || '';
  const preference = String(env.AI_NEWS_TRANSLATE_PROVIDER || '').toLowerCase();
  const wantLlm = preference === 'llm' || (preference !== 'google' && Boolean(apiKey));
  if (wantLlm && apiKey) {
    const fallbackGoogle = new GoogleTranslator({ log });
    const llm = new LlmTranslator({
      apiKey,
      baseUrl: env.AI_NEWS_LLM_BASE_URL || (env.GEMINI_API_KEY && !env.OPENAI_API_KEY ? 'https://generativelanguage.googleapis.com/v1beta/openai' : 'https://api.openai.com/v1'),
      model: env.AI_NEWS_LLM_MODEL || (env.GEMINI_API_KEY && !env.OPENAI_API_KEY ? 'gemini-2.0-flash' : 'gpt-4o-mini'),
      log,
    });
    return {
      name: llm.name,
      async translateText(text, langName) {
        const clean = normalizeWhitespace(text);
        if (!clean) return '';
        try {
          const [out] = await llm.translateBlocks([escapeHtml(clean)], langName);
          return toPlainTextFromFragment(out || '');
        } catch (error) {
          log(`    LLM title failed, using Google: ${error.message}`);
          return toPlainTextFromFragment(await fallbackGoogle.translateHtml(escapeHtml(clean)));
        }
      },
      translateBlocks: (blocks, langName) => llm.translateBlocks(blocks, langName),
    };
  }
  const google = new GoogleTranslator({ log });
  return {
    name: google.name,
    async translateText(text) {
      const clean = normalizeWhitespace(text);
      if (!clean) return '';
      // Escape first so markup-like characters in titles ("AT&T", "<3") stay text.
      const out = await google.translateHtml(escapeHtml(clean));
      return toPlainTextFromFragment(out);
    },
    translateBlocks: (blocks) => google.translateBlocks(blocks),
  };
}

/**
 * Translate every leaf block of an article fragment, preserving all block
 * structure (headings, lists, quotes, figures, tables) and inline markup.
 * Returns the rewritten HTML plus coverage stats.
 */
export async function translateArticleHtml(html, translator, { langName = 'the source language', log = () => {} } = {}) {
  const $ = cheerio.load(`<div id="translate-root">${html || ''}</div>`);
  const root = $('#translate-root');

  // Split mixed list items (text + nested list) so no lead-in text is skipped.
  root.find('li').each((_, el) => {
    const $li = $(el);
    if ($li.find('ul, ol, p, div, blockquote').length === 0) return;
    const $lead = $('<p class="li-lead"></p>');
    $li.contents().each((__, node) => {
      if (node.type === 'text') {
        $lead.append(node);
      } else if (node.type === 'tag' && !/^(ul|ol|p|div|blockquote|table|figure|pre|h[2-4])$/i.test(node.tagName || '')) {
        $lead.append(node);
      }
    });
    if (normalizeWhitespace($lead.text())) $li.prepend($lead);
    else $lead.remove();
  });

  const blocks = [];
  root.find(BLOCK_SELECTOR).each((_, el) => {
    const $el = $(el);
    if ($el.closest('#translate-root').length === 0) return;
    // A block is translatable when it has no block-level descendants.
    if ($el.find(BLOCKISH_DESCENDANT).length > 0) return;
    const text = normalizeWhitespace($el.text());
    if (!text || !hasTranslatableLetters(text)) return;
    if ($el.hasClass('li-lead') && !text) return;
    blocks.push(el);
  });

  const inputs = blocks.map((el) => ($(el).html() || '').trim());
  if (inputs.length === 0) return { html: root.html() || '', totalBlocks: 0, translatedBlocks: 0, failedBlocks: 0 };

  log(`    translating ${inputs.length} blocks with ${translator.name}...`);
  const translations = await translator.translateBlocks(inputs, langName);
  let translatedBlocks = 0;
  let failedBlocks = 0;

  blocks.forEach((el, index) => {
    const source = inputs[index];
    const raw = translations[index];
    if (!raw || !String(raw).trim()) { failedBlocks += 1; return; }
    const clean = sanitizeTranslatedFragment(raw);
    const sourceLetters = stripHtml(source).replace(/\s/g, '').length;
    const targetLetters = stripHtml(clean).replace(/\s/g, '').length;
    // Guard against empty/truncated output; keep the original rather than lose content.
    if (!targetLetters || (sourceLetters > 40 && targetLetters < sourceLetters * 0.18)) {
      failedBlocks += 1;
      return;
    }
    $(el).html(clean);
    translatedBlocks += 1;
  });

  return { html: root.html() || '', totalBlocks: blocks.length, translatedBlocks, failedBlocks };
}
