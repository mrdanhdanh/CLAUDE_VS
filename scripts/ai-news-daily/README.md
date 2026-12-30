# AI Thời Đại — newsroom pipeline

Nhật báo AI tiếng Việt tại `www/ai-news-daily/`. Pipeline quét feed quốc tế, lọc bài AI, bỏ bài cần đăng nhập/trả phí, dịch sang tiếng Việt, vẽ minh họa SVG theo nội dung bài và ghi dữ liệu tĩnh (manifest + article JSON + assets) để trang chạy trên GitHub Pages.

## Chạy tay

```bash
npm run news:daily:dry                 # quét feed + in kế hoạch, KHÔNG ghi file
npm run news:daily -- --max 8          # publish tối đa 8 bài mới (mặc định)
node scripts/ai-news-daily/pipeline.mjs --max 4 --max-age-days 21
node scripts/ai-news-daily/pipeline.mjs --refresh-illustrations   # vẽ lại SVG theo nội dung từng bài
node scripts/ai-news-daily/pipeline.mjs --source wired,heise --verbose
node scripts/ai-news-daily/pipeline.mjs --help
```

| Cờ | Mặc định | Ý nghĩa |
|---|---|---|
| `--max <n>` | 8 | Số bài mới tối đa publish trong lần chạy |
| `--max-age-days <n>` | 21 | Bỏ qua bài cũ hơn n ngày (lần quét đầu) |
| `--max-chars <n>` | 12000 | Bỏ bài quá dài để dịch tự động |
| `--source <ids>` | tất cả 28 | Chỉ quét một số nguồn (comma separated) |
| `--dry-run` | — | Chỉ đọc feed + in kế hoạch, không ghi state/manifest |
| `--verbose` | — | Log từng item bị loại, nguồn OK/lỗi, từng block dịch |
| `--refresh-illustrations` | — | Không quét feed; vẽ lại minh họa + cập nhật metadata cho bài đã đăng |

## Kho bài gốc chưa dịch (`ingest-raw.mjs`)

Lưu toàn bộ bài AI đủ điều kiện trong 3 tháng gần nhất (mặc định 90 ngày) từ 28 nguồn ở dạng **nguyên văn, chưa qua dịch máy** — không import translator, không tải trang bài, không tạo minh họa. Dùng khi chưa chọn được công cụ dịch đủ chính xác.

```bash
npm run news:raw:dry                                   # quét feed + in số lượng, không ghi file
npm run news:raw -- --days 90 --max-items 350          # lưu kho gốc 90 ngày (bỏ qua lastScanAt)
node scripts/ai-news-daily/ingest-raw.mjs --since 2026-09-27T17:00:00Z   # cutoff tùy chọn
node scripts/ai-news-daily/ingest-raw.mjs --reindex    # chỉ dựng lại manifest.rawArticles từ JSON đã lưu
```

| Cờ | Mặc định | Ý nghĩa |
|---|---|---|
| `--days <n>` | 90 | Cửa sổ quét tính từ lúc chạy (bỏ qua `state.lastScanAt`) |
| `--since <iso>` | — | Cutoff tuyệt đối thay cho `--days` |
| `--max-items <n>` | 200 | Số item tối đa đọc mỗi feed (tăng lên 350 để lấy đủ 3 tháng của nguồn đăng dày như OpenAI) |
| `--source <ids>` | tất cả 28 | Chỉ quét một số nguồn |
| `--dry-run` | — | Chỉ in số lượng, không ghi file |
| `--reindex` | — | Không quét feed; đọc `data/articles/*.json` có `untranslated: true` để dựng lại `rawArticles`/`raw` |

- Lọc AI (nguồn `aiOnly` giữ nguyên), dedupe URL/titleKey, bỏ mọi thứ đã có trong `state.seen` (kể cả bài đã dịch, bỏ qua vì paywall hay lỗi) → chạy lại không nhân đôi và không bao giờ gọi Google Translate cho bài trong kho gốc.
- Mỗi bài lưu `data/articles/<id>.json`: `untranslated: true`, `translation.status: 'pending'`, `translation.engine: null`, `region`, `lang`, `originalUrl`, `publishedAt`, `bodyHtml` (HTML feed đã sanitize; nếu thiếu thân thì dùng tóm tắt, ghi `contentSource: 'feed' | 'summary' | 'none'`; sau khi `fetch-full` tải đủ trang gốc → `contentSource: 'page'` + `extraction.fullText: true`), **không có `illustration`/ảnh local**.
- `manifest.rawArticles[]` giữ summary gọn cho trang chủ (id, title, dek, category, source rút gọn, url, publishedAt, region, lang, contentSource, translation status). `manifest.raw` giữ metadata kho (`windowDays`, `cutoff`, `from`, `to`, `count`, `languages`, `regions`, `sources`, `withBody`, `summaryOnly`, `noContent`, `backfilledAt`). `manifest.articles` (bài dịch) và `manifest.edition` không đổi; `manifest.stats` thêm `rawArticles`, `totalItems`, `rawLanguages`, `rawRegions` và tính `activeSources` trên cả hai kho.
- `state.seen[url]` ghi `status: 'raw'`, `articleId`, `untranslated: true`; `state.rawBackfillAt` + một entry `mode: 'raw-backfill'` trong `state.runs` (giữ 30 run gần nhất). `state.lastScanAt` của ấn phẩm dịch không bị đổi.
- `pipeline.mjs` (bản dịch) tự "chữa" `state.seen` từ `manifest.rawArticles`, bỏ qua bài `raw`, và giữ nguyên `rawArticles`/`raw` khi ghi manifest — không làm mất kho gốc ở lần chạy sau.
- Trang chủ: section `#raw-section` "Bản tin gốc" nằm sau `.home-body`, chip lọc ngôn ngữ (`aria-pressed`), lưới thẻ 3/2/1 cột, nút "Xem thêm 12 bài" + tiến độ hiển thị (chỉ render 12 thẻ/lần). Trang bài gốc `#/bai/<id>` hiển thị tiêu đề/tóm tắt/thân bài nguyên ngôn ngữ (`lang`, `dir="auto"`), banner "Bài gốc chưa dịch", không có Tóm tắt nhanh/hero minh họa, about-box "Thông tin bài gốc".

## Dịch thuật

- Có `AI_NEWS_LLM_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` → dùng LLM (OpenAI-compatible). Tuỳ chọn: `AI_NEWS_LLM_BASE_URL`, `AI_NEWS_LLM_MODEL`, `AI_NEWS_TRANSLATE_PROVIDER=llm|google`.
- Không có key → Google Translate endpoint miễn phí (dịch theo block HTML, giữ bố cục ảnh/heading/list).
- **Nghiên cứu công cụ dịch chính xác hơn Google Translate (2026)** — benchmark WMT26/Intento/Alconost, so sánh Claude, Gemini, Qwen-MT, DeepL, Hy-MT3 và đề xuất harness (ngữ cảnh bài, glossary, QA 2–3 bước, bộ vàng): `.agent/plans/ai-news-daily/translation-tools-research.md` (chưa tích hợp).

## Dịch dần trong chat (`apply-translations.mjs` + `fetch-full.mjs`)

Phương án đang dùng (chốt 28/12/2026, xem mục 9 báo cáo nghiên cứu): dịch **từng lô thủ công trong phiên chat OpenCode** bằng model miễn phí (hiện tại DeepSeek V4.1 Flash 1214 Free), không gọi translator tự động, không cần API key.

```bash
node scripts/ai-news-daily/apply-translations.mjs --status                                    # tiến độ + gợi ý bài kế tiếp + danh sách lỗi
node scripts/ai-news-daily/fetch-full.mjs --id <id>[,<id>]                                    # lấy đủ nội dung bài gốc trước khi dịch (bài lỗi → thử lại)
node scripts/ai-news-daily/fetch-full.mjs --retry-errors                                      # thử lại toàn bộ danh sách lỗi
node scripts/ai-news-daily/fetch-full.mjs --status                                            # xem danh sách chờ + danh sách lỗi
npm run news:apply-translations -- --input <batch.json> --dry-run --verbose                    # kiểm tra trước
npm run news:apply-translations -- --input <batch.json> --verbose                              # áp vào site
```

- File batch JSON (để ngoài repo, vd. thư mục tạm): `{ "batch": "batch-001", "engine": "OpenCode chat · DeepSeek V4.1 Flash 1214 Free", "articles": [{ "id", "title", "dek", "category?", "bodyHtml" }] }`.
- Mỗi bài: phải là bài gốc (`untranslated: true`) hoặc bài đã dịch `mode: 'chat'` (cập nhật lại); **chặn ghi đè** 13 bài legacy của pipeline; thân tối thiểu 40 ký tự và ≥ 35% độ dài bài gốc; phải giữ đủ link `<a href>` gốc; ảnh trong bản dịch phải có trong bài gốc; HTML qua allowlist `sanitizeBodyHtml`.
- Script tải ảnh gốc về `assets/originals/<id>/` (tối đa 24, lỗi/quá 6MB thì giữ URL gốc), dựng minh họa chủ đề `assets/illustrations/<id>.svg` bằng `illustrate.mjs`, ghi `data/articles/<id>.json` (`translation.mode: 'chat'`, `engine`, `batch`, `translatedBlocks`, `disclaimer`), chuyển bài khỏi `manifest.rawArticles` sang `manifest.articles` (cùng `id`), cập nhật `raw.*` (giữ mốc gốc `originalCount: 756`, `originalSources: 28`, `originalSourceIds`, `originalLanguages`, `originalRegions`; tăng `translatedCount`) và `state.seen[url]` (`raw` → `published`, thêm `promotedAt`, `promotedBatch`, bỏ `untranslated`). `edition.number` và `state.runs` giữ nguyên.
- Cờ: `--dry-run`, `--no-images`, `--engine <tên>`, `--batch <tên>`, `--status`, `--verbose`.
- Ba bộ đếm trong `manifest.raw`: `originalCount` (756, đợt backfill đầu — cố định), `addedCount` (bài mới do các lần get sau thêm vào danh sách chờ), `translatedCount` (bài đã dịch & xóa khỏi chờ) và `errorCount` (bài trong danh sách lỗi — không dịch). Bất biến: **`rawArticles.length + translatedCount + errorCount === originalCount + addedCount`**; `stats.totalItems === archiveTotal + 13 - errorCount`.
- Test kho gốc kiểm tra bất biến này (không còn assert `rawArticles.length ≥ 700` hay `totalItems === 769` cố định).
- **Quy tắc đủ nội dung trước khi dịch (bắt buộc):** chỉ dịch bài đã có **đủ nội dung** (`extraction.fullText === true`, lấy bằng `extractArticle` — trang gốc qua Readability hoặc feed đủ dài). Nếu **không thể lấy đủ nội dung vì bất kỳ lý do gì** (feed chỉ có tiêu đề/tóm tắt, tải trang lỗi, paywall/login, thân quá ngắn…) thì **KHÔNG dịch** — bài bị gỡ khỏi danh sách chờ `rawArticles`, chuyển sang **danh sách lỗi** `manifest.errorArticles` (`error: { stage: 'fetch-full', code, reason, attempts, firstFailedAt, lastAttemptAt }`), JSON bài gốc có `status: 'error'` + `fetchError`, `state.seen[url].status = 'error'` (vẫn `untranslated: true`, không bao giờ bị get lại). Kiểm tra lại sau bằng `fetch-full.mjs --retry-errors` hoặc `--id <id>`: thành công → bài trở lại danh sách chờ với đủ nội dung; thất bại → tăng `attempts`, cập nhật lý do.

```bash
node scripts/ai-news-daily/fetch-full.mjs --status                  # xem danh sách chờ + danh sách lỗi
node scripts/ai-news-daily/fetch-full.mjs --id <id>[,<id>]          # lấy đủ nội dung trước khi dịch (bài lỗi → thử lại)
node scripts/ai-news-daily/fetch-full.mjs --retry-errors            # thử lại toàn bộ danh sách lỗi
npm run news:fetch-full -- --id <id> --dry-run --verbose            # xem trước, không ghi file
```

- `apply-translations.mjs` tự kiểm tra quy tắc này trước khi promote: bài chưa có `extraction.fullText` → tự gọi `extractArticle` để lấy đủ nội dung; nếu fetch thất bại → chuyển bài sang danh sách lỗi và từ chối bản dịch (`failed`). Nếu lấy được đủ nội dung nhưng bản dịch quá ngắn so với bài đầy đủ (check 35%) → chỉ báo `failed`, bài vẫn ở danh sách chờ (đã enrich, dịch lại từ bản đầy đủ). `--status` in thêm danh sách lỗi + lý do.
- **Quy trình lặp:** (1) get bài mới bằng `npm run news:raw -- --days 90 --max-items 350` (hoặc `news:raw:dry` xem trước) — append bài mới vào danh sách chờ `rawArticles`, tăng `addedCount`, giữ nguyên mốc gốc `originalCount`/`originalSourceIds`/`originalLanguages`; (2) trước khi dịch một bài, chạy `fetch-full.mjs --id <id>` (hoặc để `apply-translations.mjs` tự lấy); không đủ nội dung → danh sách lỗi, không dịch; (3) dịch dần từng lô trong chat rồi áp bằng `apply-translations.mjs` — bài đã dịch bị **xóa khỏi danh sách chờ** và chuyển sang `articles`, tăng `translatedCount`; (4) `state.seen` giữ cả bài đã dịch (`published`), bài chờ (`raw`) và bài lỗi (`error`) nên lần get sau không bao giờ đưa lại các bài này vào danh sách chờ (dedupe theo URL + titleKey). Feed có summary rỗng/placeholder (`·`, `-`…) được xếp `contentSource: 'none'` (chỉ tiêu đề) thay vì tạo thân `<p>·</p>`.

## Nguồn & paywall (`sources.mjs`, `access.mjs`, `extract.mjs`)

- 28 nguồn free đã kiểm chứng; các nguồn chỉ có bài trả phí/đăng nhập (Le Monde, Nikkei xTECH, Toyo Keizai, Il Sole 24 Ore, Numerama, Decoder, The Verge, MIT Tech Review, Corriere, Sifted, Ars Technica, AI Era) đã bị loại khỏi registry.
- Nguồn trộn free + trả phí (`wired`, `elpais`, `heise`, `itmedia_ai`, `itmedia_news`) có `mixedAccess: true`: luôn tải trang bài để xác minh; nếu không xác minh được quyền đọc free → bỏ bài và ghi `skipped` + `accessWall: true` vào `state.seen` (không bao giờ đăng lại).
- `access.mjs` phát hiện gate: `content_tier` meta, JSON-LD `isAccessibleForFree` / `hasPart` / `isPremiumArticle`, DOM gate markers, teaser cuối feed/trang, text gate (đăng nhập/会員限定/订阅…), heuristic độ dài so với `wordCount` khai báo, và cắt chrome cuối bài (`stripTailChrome`).
- Bài bị bỏ vì paywall không để lại file rác (JSON/SVG/originals đã xoá).

## Minh họa thông minh (`illustrate.mjs`)

- `analyzeSubject({title, dek, text, category})` chọn chủ đề (scene) theo từ khóa trong tiêu đề/sapo/nội dung: `crypto, health, law, media, chat, money, chip, society, robot, security, model, policy, cloud, generic…`.
- SVG 1600×900 gồm scene + nhãn chủ đề + 2 keyword chip + dòng focus lấy từ bài. `--refresh-illustrations` regenerate toàn bộ bài cũ.

## Dữ liệu xuất ra

```
www/ai-news-daily/data/manifest.json           # metadata + articles (dịch) + rawArticles (gốc chờ dịch) + errorArticles (lỗi chưa đủ nội dung, không dịch) + raw + stats + edition
www/ai-news-daily/data/state.json              # lastScanAt + rawBackfillAt + seen (url/titleKey/status raw|published|error/reason) + runs
www/ai-news-daily/data/articles/<id>.json      # bài dịch (illustration subject) HOẶC bài gốc (untranslated: true; bài lỗi có fetchError)
www/ai-news-daily/assets/illustrations/<id>.svg  # chỉ cho bài dịch
www/ai-news-daily/assets/originals/<id>/...      # chỉ cho bài dịch
```

- `edition.number` chỉ tăng khi có ≥ 1 bài publish; lần chạy không publish bài nào giữ nguyên edition.
- `state.seen` theo URL canonical + titleKey → quét lại không bao giờ đăng trùng. Lookback 24h để không lỡ bài giữa 2 lần chạy.

## Giao diện (`www/ai-news-daily/`)

- 5 theme đổi bố cục + màu + phông: `broadsheet` (Nhật báo, mặc định), `midnight` (Đèn đêm), `magazine` (Tạp chí), `terminal` (Kỹ thuật), `cosmos` (Huyền bí · Vũ trụ — nền sao tinh vân, Cormorant Garamond + Manrope, lead căn giữa, thẻ kính). Chọn bằng combobox `#theme-select` ở cuối thanh chuyên mục sticky (`.topicbar-tools`, label "Giao diện"), lưu `localStorage['ai-news-daily:theme']`, script inline trong `<head>` apply trước khi vẽ (không nháy màu); font theme chỉ tải khi theme đó được dùng (`#theme-fonts`).
- Trang bài có **Tóm tắt nhanh** (`.quick-brief`): mặc định ẩn, nút `#quick-brief-toggle` (`aria-expanded`/`aria-controls`) hiện/ẩn bằng chuột hoặc bàn phím.
- **Premium UI refresh** (nạp từ `www/ai-news-daily/ai-thoi-dai-premium/styles.css`): block "AI THỜI ĐẠI — PREMIUM UI REFRESH" ở cuối `styles.css` (container 1320px, masthead/topicbar kính mờ, thẻ/panel bo chuẩn, typography lớn hơn) + section "Premium layer — integration fixes" ngay sau để giữ label "Giao diện" hiển thị và utility bar 2 dòng gọn ở mobile. Không đổi id/route/JS; chuẩn hoá bo góc: magazine 18px, terminal 8px, cosmos 18px.
- **Kho bài gốc** (block "RAW ARCHIVE" ở cuối `styles.css`, sau integration fixes): section `.raw-section` ("Bản tin gốc") dưới `.home-body`, thẻ `.raw-card` (badge ngôn ngữ, pill "Chưa dịch", tiêu đề/tóm tắt `lang` + `dir="auto"`, chuyên mục, thời gian, link "Bài gốc"), chip `.raw-chip` lọc ngôn ngữ, nút `#raw-more` + `#raw-progress`. Trang bài gốc dùng `.raw-notice`, `.raw-body`, `.raw-empty`; không có `#quick-brief-toggle`/`.article-hero`. Header/utility lấy mốc "Cập nhật" mới nhất giữa `lastScanAt` và `raw.backfilledAt`.

## GitHub Actions

`.github/workflows/ai-news-daily.yml` — chỉ `workflow_dispatch` (inputs: `max`, `max_age_days`, `dry_run`, `refresh_illustrations`, `raw_backfill`, `raw_days`). Bật `raw_backfill` để chạy `ingest-raw.mjs --days <raw_days> --max-items 350` (không dịch) thay cho pipeline dịch; mặc định chạy pipeline dịch. Chạy `npm ci` → pipeline → validate JSON (bài dịch + bài gốc `untranslated/pending`) → commit `www/ai-news-daily/`. **Không deploy Pages** (chỉ `pages.yml` deploy — KN-015). Secret tuỳ chọn: `AI_NEWS_LLM_API_KEY`.

## Kiểm thử

```bash
npx playwright test tests/e2e/ai-news-daily.spec.ts   # gồm test kho bài gốc: lọc ngôn ngữ, xem thêm, mở bài gốc, data guarantees
npx playwright test tests/e2e/ai-news.spec.ts tests/e2e/status.spec.ts   # regression
node --check scripts/ai-news-daily/*.mjs
```
