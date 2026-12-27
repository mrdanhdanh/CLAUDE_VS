/**
 * AI Thời Đại — source registry, topics and editorial classification.
 * Every source below was probed live before being added. Feeds that block
 * datacenter IPs, have no usable items, or hide the full story behind a
 * login / paywall were deliberately left out (see access.mjs and the audit
 * notes in .agent/plans/ai-news-daily/plan.md):
 *   removed 2026-12-27 — lemonde, nikkei_xtech, toyokeizai, ilsole, numerama,
 *   decoder, theverge, mittr, corriere, sifted, arstechnica, aiera.
 * Mixed free/paid sources (wired, elpais, heise, itmedia_ai, itmedia_news)
 * stay, and article-level gates are enforced at extraction time.
 */

export const REGIONS = [
  { id: 'us', name: 'Mỹ & Toàn cầu', short: 'Mỹ', flag: 'US', lang: 'en' },
  { id: 'eu', name: 'Châu Âu', short: 'EU', flag: 'EU', lang: 'mul' },
  { id: 'jp', name: 'Nhật Bản', short: 'Nhật', flag: 'JP', lang: 'ja' },
  { id: 'kr', name: 'Hàn Quốc', short: 'Hàn', flag: 'KR', lang: 'ko' },
  { id: 'cn', name: 'Trung Quốc', short: 'Trung', flag: 'CN', lang: 'zh' },
];

export const LANG_NAMES = {
  en: 'tiếng Anh',
  de: 'tiếng Đức',
  fr: 'tiếng Pháp',
  es: 'tiếng Tây Ban Nha',
  it: 'tiếng Ý',
  ja: 'tiếng Nhật',
  ko: 'tiếng Hàn',
  zh: 'tiếng Trung',
  vi: 'tiếng Việt',
};

export const LANG_BADGES = {
  en: 'EN → VI',
  de: 'DE → VI',
  fr: 'FR → VI',
  es: 'ES → VI',
  it: 'IT → VI',
  ja: '日本語 → VI',
  ko: '한국어 → VI',
  zh: '中文 → VI',
  vi: 'VI',
};

export const CATEGORIES = [
  {
    id: 'models',
    name: 'Mô hình & Nghiên cứu',
    short: 'Mô hình',
    color: '#5B45C9',
    description: 'Mô hình ngôn ngữ, nghiên cứu, benchmark và những đột phá mới từ các phòng thí nghiệm.',
    keywords: [
      'model', 'models', 'llm', 'llms', 'language model', 'foundation model', 'benchmark', 'research', 'paper',
      'arxiv', 'reasoning', 'open-source', 'open source', 'open weights', 'training', 'pretraining', 'fine-tuning',
      'distillation', 'gpt', 'gemini', 'claude', 'deepseek', 'qwen', 'kimi', 'llama', 'mistral', 'grok', 'frontier',
      'architecture', 'parameters', 'context window', 'multimodal', 'diffusion', 'transformer', 'mixture of experts',
      'モデル', '研究', '論文', 'ベンチマーク', '推論', '学習', 'オープンソース', '大規模言語モデル', '基盤モデル',
      '모델', '연구', '논문', '벤치마크', '추론', '학습', '오픈소스', '거대언어모델', '파운데이션 모델',
      '模型', '大模型', '研究', '论文', '基准', '推理', '训练', '开源', '参数', '多模态', '架构', '预训练', '微调',
    ],
  },
  {
    id: 'products',
    name: 'Sản phẩm & Ứng dụng',
    short: 'Sản phẩm',
    color: '#0B7285',
    description: 'Ra mắt sản phẩm, tính năng mới, ứng dụng AI, robot và những công cụ đáng thử.',
    keywords: [
      'launch', 'launches', 'launched', 'release', 'releases', 'released', 'unveil', 'unveils', 'rolls out',
      'rolled out', 'available', 'app', 'apps', 'feature', 'features', 'update', 'updates', 'tool', 'tools', 'agent',
      'agents', 'api', 'assistant', 'chatbot', 'robot', 'robots', 'robotics', 'device', 'gadget', 'smartphone',
      'wearable', 'product', 'products', 'beta', 'subscription', 'integration', 'plugin', 'browser', 'iphone',
      'android', 'windows', 'chrome', 'copilot', 'cursor', 'sora', 'perplexity',
      '配信', '提供開始', 'リリース', '発表', 'アプリ', '機能', 'ツール', 'エージェント', 'ロボット', '製品', '搭載', 'サービス',
      '출시', '공개', '업데이트', '앱', '기능', '도구', '에이전트', '로봇', '제품', '서비스', '플랫폼',
      '发布', '上线', '推出', '更新', '应用', '功能', '工具', '智能体', '机器人', '产品', '搭载', '服务', '平台', '亮相',
    ],
  },
  {
    id: 'bigtech',
    name: 'Big Tech & Thị trường',
    short: 'Big Tech',
    color: '#A15C07',
    description: 'Đầu tư, thương vụ, chip, hạ tầng tính toán và cuộc đua giữa các gã khổng lồ công nghệ.',
    keywords: [
      'funding', 'raises', 'raised', 'valuation', 'acquisition', 'acquires', 'acquire', 'merger', 'ipo', 'invest',
      'investment', 'investors', 'billion', 'million', 'revenue', 'profit', 'chip', 'chips', 'semiconductor',
      'datacenter', 'data center', 'data centres', 'nvidia', 'tsmc', 'samsung', 'sk hynix', 'market', 'shares',
      'stock', 'partnership', 'deal', 'price', 'pricing', 'compute', 'gpu', 'gpus', 'infrastructure', 'cloud',
      '出資', '資金調達', '買収', '評価額', '売上', '半導体', 'データセンター', '投資', '市場', '株価', '提携', '決算', '増収',
      '투자', '인수', '합병', '매출', '반도체', '데이터센터', '시가총액', '실적', '협력', '유치', '상장',
      '融资', '收购', '并购', '估值', '营收', '芯片', '算力', '数据中心', '投资', '市值', '财报', '合作', '上市', '半导体', ' IPO ',
    ],
  },
  {
    id: 'policy',
    name: 'Chính sách & An toàn',
    short: 'Chính sách',
    color: '#B3261E',
    description: 'Luật chơi, quản lý rủi ro, bản quyền, quyền riêng tư và an toàn AI trên toàn cầu.',
    keywords: [
      'regulation', 'regulator', 'regulators', 'regulatory', 'law', 'laws', 'lawsuit', 'court', 'judge', 'ban',
      'bans', 'banned', 'copyright', 'privacy', 'safety', 'security', 'policy', 'act', 'government', 'senate',
      'congress', 'european commission', 'antitrust', 'probe', 'investigation', 'election', 'misinformation',
      'risk', 'risks', 'ethics', 'consent', 'children', 'minor', 'minors', 'data protection', 'ai act', 'gdpr',
      '規制', '法', '法律', '訴訟', '裁判', '禁止', '著作権', 'プライバシー', '安全', '政策', '政府', '選挙', '規約', 'ガイドライン',
      '규제', '법', '법률', '소송', '금지', '저작권', '개인정보', '안전', '정책', '정부', '선거', '가이드라인', '윤리',
      '监管', '法规', '法律', '诉讼', '禁止', '版权', '隐私', '安全', '政策', '政府', '反垄断', '审查', '选举', '治理', '法案', '合规', '备案',
    ],
  },
  {
    id: 'society',
    name: 'Xã hội & Văn hoá',
    short: 'Xã hội',
    color: '#4A6B1F',
    description: 'AI đi vào công việc, giáo dục, y tế, nghệ thuật, truyền thông và đời sống hằng ngày.',
    keywords: [
      'work', 'worker', 'workers', 'workforce', 'job', 'jobs', 'employment', 'education', 'school', 'schools',
      'student', 'students', 'university', 'teacher', 'health', 'healthcare', 'hospital', 'doctor', 'art', 'artist',
      'artists', 'culture', 'film', 'movie', 'music', 'creator', 'creators', 'media', 'news', 'social', 'family',
      'child', 'children', 'travel', 'sport', 'sports', 'game', 'gaming', 'love', 'relationship', 'death', 'people',
      'human', 'humans', 'voice', 'actors', 'language',
      '働く', '仕事', '雇用', '教育', '学校', '大学', '医療', '病院', '芸術', '文化', '映画', '音楽', 'クリエイター', 'メディア', '社会', '人間', '声優',
      '일자리', '노동', '교육', '학교', '대학', '의료', '병원', '예술', '문화', '영화', '음악', '크리에이터', '미디어', '사회', '인간', '성우',
      '工作', '就业', '教育', '学校', '大学', '医疗', '医院', '艺术', '文化', '电影', '音乐', '创作者', '媒体', '社会', '人类', '配音', '演员',
    ],
  },
];

/** AI relevance for general-purpose technology feeds. */
const AI_RE_CASE_SENSITIVE = /(?:^|[^A-Za-z])AI(?:[^A-Za-z]|$)|AGI|LLM|GPT|OpenAI|ChatGPT|Anthropic|Claude|Gemini|DeepMind|DeepSeek|Qwen|Kimi|Copilot|Grok|NVIDIA|Nvidia|Hugging Face/;
const AI_RE_I = /\b(?:artificial intelligence|machine learning|deep learning|neural network|generative|chatbot|agentic|ai agents?|ai models?|ai chips?|ai safety|ai regulation|ai startup|foundation model|large language model|robotics?|semiconductors?|chatgpt|openai|anthropic|deepseek|mistral|perplexity|cursor)\b/i;
const AI_RE_CJK = /人工知能|生成AI|AIエージェント|エージェント|大規模言語モデル|機械学習|ディープラーニング|半導体|ロボット|인공지능|생성형\s?AI|AI\s?에이전트|에이전트|거대언어모델|머신러닝|딥러닝|반도체|로봇|人工智能|大模型|生成式|机器学习|深度学习|智能体|ai智能体|算力|芯片|机器人|智驾|自动驾驶|具身智能/iu;

export function isAIRelated(text) {
  const value = String(text || '');
  return AI_RE_CASE_SENSITIVE.test(value) || AI_RE_I.test(value) || AI_RE_CJK.test(value);
}

function keywordRegex(keyword) {
  const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Latin keywords need token boundaries ("act" must not match "exactly").
  if (/^[A-Za-z0-9 .+-]+$/.test(keyword.trim())) {
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, 'gi');
  }
  return null;
}

const CATEGORY_MATCHERS = CATEGORIES.map((cat) => ({
  id: cat.id,
  exact: cat.keywords.map((kw) => ({ kw, re: keywordRegex(kw) })),
}));

function countKeyword(text, entry) {
  if (!text) return 0;
  if (entry.re) {
    entry.re.lastIndex = 0;
    return (text.match(entry.re) || []).length;
  }
  return text.split(entry.kw).length - 1;
}

/**
 * Classify an article into one of five topics.
 * Title hits weigh 4x, dek/summary hits 1x. Policy wins ties because
 * regulation stories often mention "AI model" and "product" in passing.
 */
export function categorize(title, summary = '') {
  const titleLow = String(title || '').toLowerCase();
  const summaryLow = String(summary || '').toLowerCase();
  const scores = {};
  for (const cat of CATEGORY_MATCHERS) {
    let score = 0;
    for (const entry of cat.exact) {
      score += countKeyword(titleLow, entry) * 4;
      score += countKeyword(summaryLow, entry);
    }
    // A few high-signal fallbacks for short headlines.
    if (cat.id === 'policy' && /\b(ai act|regulation|regulator|lawsuit|copyright|ban(ned)?|safety|policy)\b/i.test(titleLow)) score += 3;
    if (cat.id === 'bigtech' && /\b(funding|raises?|valuation|acquisition|acquires?|ipo|billion|million|chip|nvidia|revenue)\b/i.test(titleLow)) score += 3;
    if (cat.id === 'models' && /\b(gpt|gemini|claude|deepseek|qwen|kimi|llama|mistral|llm|benchmark|model)\b/i.test(titleLow)) score += 2;
    if (cat.id === 'products' && /\b(launch(es|ed)?|release(s|d)?|unveil(s|ed)?|rolls? out|available|update|app|agent|robot)\b/i.test(titleLow)) score += 2;
    scores[cat.id] = score;
  }
  const order = ['policy', 'models', 'bigtech', 'products', 'society'];
  let best = 'products';
  let bestScore = 0;
  for (const id of order) {
    if (scores[id] > bestScore) {
      bestScore = scores[id];
      best = id;
    }
  }
  return bestScore > 0 ? best : 'products';
}

/**
 * Curated multilingual source registry (28 free-to-read feeds, 5 regions,
 * 6 languages). aiOnly feeds are dedicated AI publications → every item is
 * accepted. General technology feeds are filtered through isAIRelated().
 */
export const SOURCES = [
  // ── US & global ────────────────────────────────────────────────────────────
  { id: 'techcrunch', name: 'TechCrunch AI', region: 'us', lang: 'en', aiOnly: true, tier: 1, feed: 'https://techcrunch.com/category/artificial-intelligence/feed/', homepage: 'https://techcrunch.com/category/artificial-intelligence/' },
  { id: 'wired', name: 'WIRED AI', region: 'us', lang: 'en', aiOnly: true, tier: 1, mixedAccess: true, feed: 'https://www.wired.com/feed/tag/ai/latest/rss', homepage: 'https://www.wired.com/tag/artificial-intelligence/' },
  { id: 'deepmind', name: 'Google DeepMind', region: 'us', lang: 'en', aiOnly: true, tier: 1, feed: 'https://deepmind.google/blog/rss.xml', homepage: 'https://deepmind.google/discover/blog/' },
  { id: 'openai', name: 'OpenAI News', region: 'us', lang: 'en', aiOnly: true, tier: 1, feed: 'https://openai.com/news/rss.xml', homepage: 'https://openai.com/news/' },
  { id: 'ieee', name: 'IEEE Spectrum AI', region: 'us', lang: 'en', aiOnly: true, tier: 2, feed: 'https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss', homepage: 'https://spectrum.ieee.org/topic/artificial-intelligence/' },
  { id: 'microsoft', name: 'Microsoft Source AI', region: 'us', lang: 'en', aiOnly: true, tier: 2, feed: 'https://news.microsoft.com/source/topics/ai/feed/', homepage: 'https://news.microsoft.com/source/topics/ai/' },
  { id: 'mitnews', name: 'MIT News AI', region: 'us', lang: 'en', aiOnly: true, tier: 2, feed: 'https://news.mit.edu/rss/topic/artificial-intelligence2', homepage: 'https://news.mit.edu/topic/artificial-intelligence2' },
  { id: 'huggingface', name: 'Hugging Face Blog', region: 'us', lang: 'en', aiOnly: true, tier: 2, feed: 'https://huggingface.co/blog/feed.xml', homepage: 'https://huggingface.co/blog' },
  { id: 'nvidia', name: 'NVIDIA AI Blog', region: 'us', lang: 'en', aiOnly: true, tier: 2, feed: 'https://blogs.nvidia.com/blog/category/generative-ai/feed/', homepage: 'https://blogs.nvidia.com/blog/category/generative-ai/' },

  // ── Europe ─────────────────────────────────────────────────────────────────
  { id: 'techeu', name: 'Tech.eu', region: 'eu', lang: 'en', aiOnly: false, tier: 2, feed: 'https://tech.eu/feed/', homepage: 'https://tech.eu/' },
  { id: 'eu_digital', name: 'EU Digital Strategy', region: 'eu', lang: 'en', aiOnly: false, tier: 1, feed: 'https://digital-strategy.ec.europa.eu/en/rss.xml', homepage: 'https://digital-strategy.ec.europa.eu/en' },
  { id: 'heise', name: 'heise online', region: 'eu', lang: 'de', aiOnly: false, tier: 1, mixedAccess: true, feed: 'https://www.heise.de/rss/heise-atom.xml', homepage: 'https://www.heise.de/' },
  { id: 'elpais', name: 'El País Tecnología', region: 'eu', lang: 'es', aiOnly: false, tier: 1, mixedAccess: true, feed: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada', homepage: 'https://elpais.com/tecnologia/' },
  { id: 'siliconrepublic', name: 'Silicon Republic', region: 'eu', lang: 'en', aiOnly: false, tier: 2, feed: 'https://www.siliconrepublic.com/feed', homepage: 'https://www.siliconrepublic.com/' },

  // ── Japan ──────────────────────────────────────────────────────────────────
  { id: 'itmedia_ai', name: 'ITmedia AI+', region: 'jp', lang: 'ja', aiOnly: true, tier: 1, mixedAccess: true, feed: 'https://rss.itmedia.co.jp/rss/2.0/aiplus.xml', homepage: 'https://www.itmedia.co.jp/aiplus/' },
  { id: 'ainow', name: 'AINOW', region: 'jp', lang: 'ja', aiOnly: true, tier: 2, feed: 'https://ainow.ai/feed/', homepage: 'https://ainow.ai/' },
  { id: 'gigazine', name: 'GIGAZINE', region: 'jp', lang: 'ja', aiOnly: false, tier: 2, feed: 'https://gigazine.net/news/rss_2.0/', homepage: 'https://gigazine.net/' },
  { id: 'itmedia_news', name: 'ITmedia NEWS', region: 'jp', lang: 'ja', aiOnly: false, tier: 2, mixedAccess: true, feed: 'https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml', homepage: 'https://www.itmedia.co.jp/news/' },

  // ── Korea ──────────────────────────────────────────────────────────────────
  { id: 'aitimes', name: 'AI Times', region: 'kr', lang: 'ko', aiOnly: true, tier: 1, feed: 'https://www.aitimes.com/rss/allArticle.xml', homepage: 'https://www.aitimes.com/' },
  { id: 'bloter', name: 'Bloter', region: 'kr', lang: 'ko', aiOnly: false, tier: 2, feed: 'https://www.bloter.net/rss/allArticle.xml', homepage: 'https://www.bloter.net/' },
  { id: 'itworld_kr', name: 'ITWorld Korea', region: 'kr', lang: 'ko', aiOnly: false, tier: 2, feed: 'https://www.itworld.co.kr/rss/', homepage: 'https://www.itworld.co.kr/' },
  { id: 'ciokr', name: 'CIO Korea', region: 'kr', lang: 'ko', aiOnly: false, tier: 2, feed: 'https://www.ciokorea.com/rss/', homepage: 'https://www.ciokorea.com/' },
  { id: 'venturesquare', name: 'VentureSquare', region: 'kr', lang: 'ko', aiOnly: false, tier: 2, feed: 'https://www.venturesquare.net/feed', homepage: 'https://www.venturesquare.net/' },
  { id: 'yonhap', name: 'Yonhap News', region: 'kr', lang: 'ko', aiOnly: false, tier: 1, feed: 'https://www.yna.co.kr/rss/news.xml', homepage: 'https://www.yna.co.kr/' },

  // ── China ──────────────────────────────────────────────────────────────────
  { id: 'kr36', name: '36Kr', region: 'cn', lang: 'zh', aiOnly: false, tier: 1, feed: 'https://www.36kr.com/feed', homepage: 'https://36kr.com/' },
  { id: 'qbitai', name: '量子位 QbitAI', region: 'cn', lang: 'zh', aiOnly: true, tier: 1, feed: 'https://www.qbitai.com/feed', homepage: 'https://www.qbitai.com/' },
  { id: 'tmtpost', name: '钛媒体 TMTPost', region: 'cn', lang: 'zh', aiOnly: false, tier: 2, feed: 'https://www.tmtpost.com/rss', homepage: 'https://www.tmtpost.com/' },
  { id: 'ifanr', name: '爱范儿 ifanr', region: 'cn', lang: 'zh', aiOnly: false, tier: 2, feed: 'https://www.ifanr.com/feed', homepage: 'https://www.ifanr.com/' },
];

export const SOURCE_BY_ID = new Map(SOURCES.map((source) => [source.id, source]));

export function publicSource(source) {
  return {
    id: source.id,
    name: source.name,
    region: source.region,
    lang: source.lang,
    langName: LANG_NAMES[source.lang] || source.lang,
    homepage: source.homepage,
    tier: source.tier,
  };
}

export function publicCategories() {
  return CATEGORIES.map(({ id, name, short, description, color }) => ({ id, name, short, description, color }));
}
