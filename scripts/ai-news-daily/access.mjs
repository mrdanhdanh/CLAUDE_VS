/**
 * AI Thời Đại — access-wall detection & tail-chrome cleanup.
 *
 * The site only publishes stories a reader can finish without logging in or
 * paying. Mixed free/premium sources (WIRED, El País, heise, ITmedia…) stay in
 * the registry, but every candidate is checked at extraction time:
 *
 *   1. Page signals: `article:content_tier`, JSON-LD `isAccessibleForFree`,
 *      `isPremiumArticle`, `payWall.docRulesView = PayView`.
 *   2. Teaser endings in feed content ("Continue reading…", "Lire la suite"…).
 *   3. Login / subscription prompts near the end of the extracted text, in all
 *      supported source languages (plus Vietnamese after translation).
 *   4. Latin-script length heuristic: extracted words vs. JSON-LD wordCount.
 *
 * It also strips trailing site chrome (related-story widgets, copyright lines,
 * "report via KakaoTalk" footers…) before and after translation.
 */
import * as cheerio from 'cheerio';
import { normalizeWhitespace } from './lib.mjs';

export class AccessWallError extends Error {
  constructor(reason) {
    super(`access-wall: ${reason}`);
    this.name = 'AccessWallError';
    this.code = 'ACCESS_WALL';
    this.wallReason = reason;
  }
}

const GATE_META_VALUES = /^(locked|premium|paid|subscriber|subscribers|members|member|paywall|registered|login|restricted)$/i;
const LOCKED_JSONLD_RE = /"(?:isAccessibleForFree|is_free)"\s*:\s*"?false\b/i;
const PREMIUM_FLAG_RE = /"(?:isPremiumArticle|isPremium|isPaywalled)"\s*:\s*true\b/i;
const PAYVIEW_RE = /"docRulesView"\s*:\s*"(?:PayView|Paywall|Locked|Premium)"/i;
const HARD_GATE_HTML_RE = /(?:class=["'][^"']*\b(?:paywall-hidden-content|o-premium-content)\b|id=["']?modalPayWall|data-testid=["'][^"']*paywall-hard)/i;

/** Inspect the raw HTML of an article page for structured paywall signals. */
export function detectPageAccessWall(html) {
  const source = String(html || '');
  if (!source) return { walled: false };
  const reasons = [];

  // <meta property|name="article:content_tier" content="premium">
  for (const match of source.matchAll(/<meta\b[^>]+>/gi)) {
    const tag = match[0];
    const key = (/<meta\b[^>]+(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag) || [])[1] || '';
    const content = (/<meta\b[^>]+content\s*=\s*["']([^"']*)["']/i.exec(tag) || [])[1] || '';
    if (!key || !content) continue;
    if (!/^(?:article:content_tier|content_tier|article:access|access|paywall|isAccessibleForFree)$/i.test(key)) continue;
    const normalized = content.trim().toLowerCase();
    if (/^isaccessibleforfree$/i.test(key) && /^(?:true|1)$/.test(normalized)) continue;
    if (GATE_META_VALUES.test(normalized) || /^(?:false|0)$/.test(normalized)) {
      reasons.push(`meta ${key.toLowerCase()}=${normalized}`);
    }
  }

  if (LOCKED_JSONLD_RE.test(source)) reasons.push('json-ld isAccessibleForFree=false');
  if (PREMIUM_FLAG_RE.test(source)) reasons.push('json-ld premium flag');
  if (PAYVIEW_RE.test(source)) reasons.push('docRulesView=PayView');
  if (HARD_GATE_HTML_RE.test(source)) reasons.push('hard paywall markup');

  const unique = [...new Set(reasons)];
  return unique.length ? { walled: true, reason: unique.join(', ') } : { walled: false };
}

/**
 * Declared word count from the page's own Article JSON-LD (soft signal only).
 * Page bundles often contain unrelated wordCount keys (ad configs, layout
 * presets…), so only structured Article/NewsArticle objects are trusted.
 */
export function declaredWordCount(html) {
  const source = String(html || '');
  let best = 0;
  const visit = (node) => {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!node || typeof node !== 'object') return;
    const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
    const isArticle = types.some((t) => /Article|BlogPosting|ReportageNewsArticle/i.test(String(t || '')));
    const words = typeof node.wordCount === 'number' ? node.wordCount : parseInt(node.wordCount, 10);
    if (isArticle && Number.isFinite(words) && words > best) best = words;
    if (node['@graph']) visit(node['@graph']);
    if (node.mainEntity) visit(node.mainEntity);
    if (node.hasPart) {
      const parts = Array.isArray(node.hasPart) ? node.hasPart : [node.hasPart];
      for (const part of parts) {
        if (part && typeof part === 'object' && /Article/i.test(String(part['@type'] || ''))) visit(part);
      }
    }
  };
  for (const match of source.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(match[1].trim()));
    } catch {
      // Malformed JSON-LD is common; ignore this block.
    }
  }
  return best;
}

/** Teaser endings that RSS feeds add when they only syndicate a preview. */
const FEED_TEASER_END_RE = /(?:…|\.\.\.|\[…\]|\[\.\.\.\])\s*(?:Continue reading|Read more|Read the full (?:story|article|post)|Read full article|Keep reading|Lire la suite|Lire l['’]article|Weiterlesen|Seguir leyendo|Sigue leyendo|Leer más|Continua a leggere|Leggi tutto|続きを読む|続きを表示|더\s*보기|阅读全文|查看全文|点击查看全文)\s*[.…]?\s*$/i;
const FEED_TEASER_ANY_RE = /\b(?:Continue reading|Read the full (?:story|article|post)|Read full article)\b\s*[.…→›»]?\s*$/i;

export function looksLikeFeedTeaser(text) {
  const tail = String(text || '').replace(/\s+/g, ' ').trim().slice(-420);
  if (!tail) return false;
  if (FEED_TEASER_END_RE.test(tail)) return true;
  if (tail.length <= 1400 && FEED_TEASER_ANY_RE.test(tail)) return true;
  return false;
}

/**
 * Login / paywall prompts printed inside the article body. Only checked on
 * the tail of the extracted text so an in-body quote about subscriptions does
 * not trigger a false positive.
 */
const GATE_TEXT_PATTERNS = [
  // English
  /(?:already a (?:subscriber|member)|subscribers?[- ]only|subscribe (?:now )?to (?:continue|keep) reading|sign in to (?:continue|keep) reading|log ?in to (?:continue|read)|create a (?:free )?account to (?:continue|read)|this (?:article|story) is (?:for|only for|exclusive to) (?:subscribers|members)|to (?:read|continue reading) the full (?:story|article)|get (?:unlimited|full) access|unlock (?:this|the full) (?:article|story)|continue reading with a subscription|start (?:your )?free trial to (?:read|continue))/i,
  // French
  /(?:déjà abonné|réservé aux abonnés|pour lire la suite|abonnez-vous pour (?:lire|continuer)|cet article est réservé|créer un compte pour (?:lire|continuer)|la suite est réservée|offre (?:d['’])?abonnement|profitez de (?:cet|tous les) articles)/i,
  // German
  /(?:bereits abonnent|nur für abonnenten|für abonnenten|weiterlesen mit|jetzt (?:heise\+ )?abonnent werden|melden sie sich an, um weiterzulesen|anmelden, um weiterzulesen|mit einem (?:heise\+ )?(?:abo|abonnement) weiterlesen|dieser artikel ist (?:nur )?für abonnenten|exklusiv für (?:heise\+ )?abonnenten|jetzt abo (?:sichern|abschließen))/i,
  // Spanish
  /(?:ya eres suscriptor|contenido exclusivo para suscriptores|suscríbete para (?:seguir )?leer|para seguir leyendo|este artículo es (?:solo )?para suscriptores|hazte suscriptor|disfruta de (?:contenido|acceso) (?:ilimitado|exclusivo)|si ya eres suscriptor|inicia sesión para (?:leer|continuar))/i,
  // Italian
  /(?:sei già abbonato|contenuto riservato agli abbonati|abbonati per (?:continuare|leggere)|continua a leggere con|questo articolo è riservato|accedi per (?:leggere|continuare)|scopri l['’]offerta|abbonamento digitale)/i,
  // Japanese
  /(?:有料会員|会員登録が必要|会員限定|残り\s*\d+\s*文字|続きを読むには|ログインして(?:続きを|記事を)|無料会員登録|この記事は(?:有料|会員限定|プレミアム)|登録して(?:続きを読む|記事を読む)|今すぐ登録|ログインが必要|すでに会員|有料プラン)/i,
  // Korean
  /(?:구독자\s*전용|유료\s*구독|로그인\s*후\s*(?:읽|계속|확인)|회원가입\s*후|구독하고\s*계속|구독\s*회원|기사\s*전문|이 기사는 (?:유료|회원|구독)|무료회원 가입|나머지\s*\d+자|계속 읽으려면|로그인이 필요|구독\s*신청)/i,
  // Chinese
  /(?:付费阅读|订阅后阅读|订阅解锁|开通会员|登录后继续|登录后阅读|会员专享|付费会员|剩余\s*\d+\s*字|继续阅读需订阅|订阅即可(?:阅读|查看)|本文为付费|本文为(?:会员|VIP)|成为会员|立即订阅|免费注册后阅读)/i,
  // Vietnamese (post-translation leftovers)
  /(?:bạn đã là (?:người đăng ký|thành viên)|đăng nhập để (?:tiếp tục|đọc tiếp|đọc bài)|dành riêng cho (?:thành viên|người đăng ký|thuê bao)|đăng ký để đọc tiếp|mở khóa bài viết này|bài viết này chỉ dành cho|tiếp tục đọc với tư cách|tạo tài khoản miễn phí để|đọc toàn bộ (?:bài viết|nội dung)|nội dung này dành cho (?:thành viên|người đăng ký)|mua gói (?:đăng ký|hội viên)|dùng thử miễn phí để)/i,
];

/** Check the last part of extracted text for login / subscription prompts. */
export function detectTextAccessWall(text) {
  const clean = normalizeWhitespace(text);
  if (!clean) return { walled: false };
  const tail = clean.slice(-680);
  for (const pattern of GATE_TEXT_PATTERNS) {
    const match = tail.match(pattern);
    if (match) return { walled: true, reason: `gate text "${match[0].slice(0, 60)}"` };
  }
  return { walled: false };
}

const LATIN_LANGS = new Set(['en', 'de', 'es', 'fr', 'it', 'vi', 'nl', 'pt']);

/** Soft heuristic: a Latin-script preview that is much shorter than declared. */
export function looksLikePreview({ actualWords, declaredWords, lang }) {
  if (!LATIN_LANGS.has(String(lang || '').toLowerCase())) return false;
  if (!declaredWords || declaredWords < 300 || !actualWords) return false;
  return actualWords < declaredWords * 0.45;
}

/**
 * Trailing blocks that are site chrome rather than story content. Matched
 * against the text of an element located in the last part of the article.
 */
export const TAIL_CHROME_PATTERNS = [
  // Korean portals
  /Báo cáo qua KakaoTalk|KakaoTalk\s*okjebo|Cấm sao chép\s*\/?\s*phân phối lại|무단\s*전재|재배포\s*금지|기사\s*제보|카카오톡\s*제보/i,
  // Copyright footers
  /^(?:Mọi quyền được bảo lưu|Bản quyền\s*©|Copyright\s*©|©\s*\d{4}|All rights reserved|Todos los derechos reservados|Tous droits réservés|Alle Rechte vorbehalten|無断転載|著作権|版权所有|未经授权)/i,
  // Recommended / related widgets
  /^(?:Các bài viết được đề xuất cho bạn|Bài viết được đề xuất|Bài viết liên quan|Đề xuất cho bạn|Recommended(?: for you| stories| articles)?|You may also like|Related(?: stories| articles)?|À lire aussi|Sur le même sujet|Das könnte Sie auch interessieren|Mehr zum Thema|Te puede interesar|Contenido relacionado|関連記事|おすすめ(?:記事|コンテンツ)|関連コンテンツ|관련\s*기사|추천\s*기사|相关阅读|相关文章|推荐阅读|相关推荐)\b/i,
  // Account walls translated into Vietnamese by our pipeline
  /^(?:Bạn đã là người đăng ký|Đã là người đăng ký|Đăng nhập để (?:tiếp tục|đọc tiếp)|Quay lại trang chủ|Chủ đề phổ biến|Xếp hạng bài viết phổ biến|Đặc biệt\s*PR)$/i,
  // Account walls in source languages
  /^(?:Already a subscriber|Sign in to (?:continue|read)|Log in to continue|Subscribe to (?:continue|read)|Déjà abonné|Se connecter|Bereits Abonnent|Anmelden|Ya eres suscriptor|Iniciar sesión|Sei già abbonato|Accedi|ログイン|会員登録|新規登録|ログインして(?:続きを|記事を)|有料会員|로그인|회원가입|구독|登录|注册|订阅)/i,
];

const TAIL_BLOCK_SELECTOR = 'p, div, section, aside, h2, h3, h4, ul, ol, figure, blockquote, table, pre';

function textOf($, node) {
  return normalizeWhitespace($(node).text());
}

/**
 * Remove trailing chrome blocks from an article HTML fragment. Only nodes
 * starting in the last 45% of the text are eligible, and we only climb to a
 * parent that is itself mostly chrome (or small enough to be a widget).
 */
export function stripTailChrome(html) {
  let current = String(html || '');
  for (let pass = 0; pass < 5; pass += 1) {
    const $ = cheerio.load(`<div id="trim-root">${current}</div>`);
    const root = $('#trim-root');
    const totalText = normalizeWhitespace(root.text()).length;
    if (totalText < 120) break;

    // Flattened text offset for every block element.
    const offsets = new Map();
    let cursor = 0;
    const walk = (node) => {
      if (node.type === 'text') { cursor += normalizeWhitespace(node.data || '').length; return; }
      if (node.type === 'tag' && node.tagName && TAIL_BLOCK_SELECTOR.includes(node.tagName)) offsets.set(node, cursor);
      for (const child of node.children || []) walk(child);
    };
    walk(root[0]);

    const candidates = root.find(TAIL_BLOCK_SELECTOR).toArray()
      .map((el) => ({ el, offset: offsets.get(el) || 0, text: textOf($, el) }))
      .filter((item) => item.text.length > 0 && item.offset / totalText >= 0.55
        && TAIL_CHROME_PATTERNS.some((re) => re.test(item.text)));
    if (candidates.length === 0) break;

    let node = candidates[0].el;
    for (;;) {
      const parent = node.parent;
      if (!parent || parent === root[0] || parent.type !== 'tag') break;
      const parentText = textOf($, parent).length;
      const nodeText = textOf($, node).length;
      if (parentText <= 1600 || (parentText > 0 && nodeText / parentText >= 0.8)) node = parent;
      else break;
    }
    const $node = $(node);
    $node.nextAll().remove();
    $node.remove();
    current = normalizeWhitespace(root.html() || '');
  }
  return current;
}
