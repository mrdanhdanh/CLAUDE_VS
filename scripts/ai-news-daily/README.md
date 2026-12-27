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

## Dịch thuật

- Có `AI_NEWS_LLM_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` → dùng LLM (OpenAI-compatible). Tuỳ chọn: `AI_NEWS_LLM_BASE_URL`, `AI_NEWS_LLM_MODEL`, `AI_NEWS_TRANSLATE_PROVIDER=llm|google`.
- Không có key → Google Translate endpoint miễn phí (dịch theo block HTML, giữ bố cục ảnh/heading/list).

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
www/ai-news-daily/data/manifest.json           # metadata + danh sách bài + stats + edition
www/ai-news-daily/data/state.json              # lastScanAt + seen (url/titleKey/status/reason) + runs
www/ai-news-daily/data/articles/<id>.json      # nội dung bài đã dịch + illustration subject
www/ai-news-daily/assets/illustrations/<id>.svg
www/ai-news-daily/assets/originals/<id>/...
```

- `edition.number` chỉ tăng khi có ≥ 1 bài publish; lần chạy không publish bài nào giữ nguyên edition.
- `state.seen` theo URL canonical + titleKey → quét lại không bao giờ đăng trùng. Lookback 24h để không lỡ bài giữa 2 lần chạy.

## Giao diện (`www/ai-news-daily/`)

- 5 theme đổi bố cục + màu + phông: `broadsheet` (Nhật báo, mặc định), `midnight` (Đèn đêm), `magazine` (Tạp chí), `terminal` (Kỹ thuật), `cosmos` (Huyền bí · Vũ trụ — nền sao tinh vân, Cormorant Garamond + Manrope, lead căn giữa, thẻ kính). Chọn bằng combobox `#theme-select` ở cuối thanh chuyên mục sticky (`.topicbar-tools`, label "Giao diện"), lưu `localStorage['ai-news-daily:theme']`, script inline trong `<head>` apply trước khi vẽ (không nháy màu); font theme chỉ tải khi theme đó được dùng (`#theme-fonts`).
- Trang bài có **Tóm tắt nhanh** (`.quick-brief`): mặc định ẩn, nút `#quick-brief-toggle` (`aria-expanded`/`aria-controls`) hiện/ẩn bằng chuột hoặc bàn phím.
- **Premium UI refresh** (nạp từ `www/ai-news-daily/ai-thoi-dai-premium/styles.css`): block "AI THỜI ĐẠI — PREMIUM UI REFRESH" ở cuối `styles.css` (container 1320px, masthead/topicbar kính mờ, thẻ/panel bo chuẩn, typography lớn hơn) + section "Premium layer — integration fixes" ngay sau để giữ label "Giao diện" hiển thị và utility bar 2 dòng gọn ở mobile. Không đổi id/route/JS; chuẩn hoá bo góc: magazine 18px, terminal 8px, cosmos 18px.

## GitHub Actions

`.github/workflows/ai-news-daily.yml` — chỉ `workflow_dispatch` (inputs: `max`, `max_age_days`, `dry_run`, `refresh_illustrations`). Chạy `npm ci` → pipeline → validate JSON → commit `www/ai-news-daily/`. **Không deploy Pages** (chỉ `pages.yml` deploy — KN-015). Secret tuỳ chọn: `AI_NEWS_LLM_API_KEY`.

## Kiểm thử

```bash
npx playwright test tests/e2e/ai-news-daily.spec.ts
npx playwright test tests/e2e/ai-news.spec.ts tests/e2e/status.spec.ts   # regression
node --check scripts/ai-news-daily/*.mjs
```
