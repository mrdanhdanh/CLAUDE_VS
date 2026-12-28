# Plan — AI Thời Đại

## Todos
- [x] 1. Docs PRD/Design/Plan (folder `.agent/plans/ai-news-daily/`)
- [x] 2. Pipeline libs: sources, feed parser, extractor (Readability/cheerio), image localization
- [x] 3. Translator: LLM provider + Google fallback, block HTML preserving
- [x] 4. SVG illustration generator (motif chủ đề, deterministic seed) → nâng cấp subject-aware ở Phase 14
- [x] 5. Orchestrator: state/dedupe/lastScanAt, selection đa vùng, manifest + article JSON, CLI flags
- [x] 6. Workflow `workflow_dispatch` (`.github/workflows/ai-news-daily.yml`, không deploy Pages) + npm scripts `news:daily`/`news:daily:dry` + `scripts/ai-news-daily/README.md`
- [x] 7. Chạy pipeline thật lần 1 (9 bài seed, 5 vùng, edition 1) + lần 2 (`--max 4`: 4 bài mới → 13 bài, edition 2, lastScanAt tăng, không trùng)
- [x] 8. Frontend: `index.html`, `styles.css`, `app.js` (home/topic/article, hash router, states)
- [x] 9. Tích hợp: card trang chính (14 demos, copy "28 nguồn"), `serve.json` rewrite, giữ nguyên trang `ai-news` cũ
- [x] 10. E2E tests `tests/e2e/ai-news-daily.spec.ts` (7 tests: home/topic/article, 4 themes, quick brief, responsive 4×3, data guarantees)
- [x] 11. Visual verify Playwright screenshots 4 giao diện × 3 viewport (home/topic/article) + fix
- [x] 12. Loại bỏ nguồn/bài cần đăng nhập/trả phí (audit 40 nguồn → 28 nguồn; gate detection trong extractor; dọn bài đã đăng)
- [x] 13. Combobox chọn giao diện + 3 giao diện mới (midnight, magazine, terminal; bố cục, màu, phông chữ khác biệt; lưu localStorage)
- [x] 14. Minh họa phù hợp nội dung bài (analyzeSubject + refresh toàn bộ bài cũ)
- [x] 15. Nút ẩn/hiện Tóm tắt nhanh trong bài viết (mặc định ẩn, aria-expanded/aria-controls, bàn phím, style theo theme)
- [x] 16. Verify lại toàn bộ (pipeline lần 2, Playwright 4 giao diện × 3 viewport, e2e mới, regression `ai-news`/`status`/`responsive`/`workflows-guard`/`hooks-integrity`/`slop-check`)
- [x] 17. Sắp xếp lại combobox giao diện: chuyển từ utility bar sang cuối thanh chuyên mục sticky (`.topicbar-tools`), utility bar còn metadata gọn 2 dòng ở 375px (Phase 15)
- [x] 18. Theme thứ 5 `cosmos` — "Huyền bí · Vũ trụ" + cập nhật e2e/probe/docs, verify 5 giao diện × 375/768/1280 + regression + audit (Phase 15)

## Phase 12 — Access-wall cleanup (theo yêu cầu người dùng)
- **Nguồn bị loại khỏi registry** (bằng chứng probe live 27/12/2026):
  - `lemonde` — HTTP 402 Payment Required, bài trả phí.
  - `nikkei_xtech` — `modalPayWall`, 有料会員限定, chỉ teaser.
  - `toyokeizai` — 有料会員登録, teaser ~700 ký tự.
  - `ilsole` — `payWall.docRulesView = PayView`, subscription active.
  - `numerama` — Numerama+ premium (`o-premium-content`, teaser 327 ký tự, "Déjà abonné ?").
  - `decoder` — `isAccessibleForFree:false`, `.paywall-hidden-content`, preview + bảng giá/đăng nhập.
  - `theverge` — JSON-LD `isAccessibleForFree:false`, category `paywall-hard`, `isPaywallEligible:true`.
  - `mittr` — `hasPart.isAccessibleForFree:false` cho `.content-area` (Piano paywall).
  - `corriere` — Corriere Premium (không có bài free nào trong feed để xác minh).
  - `sifted` — HTTP 403 chặn đọc bài, feed rỗng.
  - `arstechnica` — HTTP 405 chặn trang, feed chỉ teaser "Read full article".
  - `aiera` — trang không có thân bài (0 đoạn > 30 ký tự), feed teaser.
- **Nguồn trộn free + trả phí → giữ nguồn, lọc từng bài** trong `access.mjs`:
  - `wired` (`article:content_tier` ≠ free / `isAccessibleForFree:false` → skip)
  - `elpais` (`isPremiumArticle:true`, `isAccessibleForFree:false` → skip; 403 khi không xác minh được → skip)
  - `heise` (`article:content_tier` ≠ free → skip)
  - `itmedia_ai`, `itmedia_news` (gate text 会員限定 / 続きを読むには…登録が必要 → skip)
- **Gate detection** (`scripts/ai-news-daily/access.mjs`): meta content_tier, JSON-LD isAccessibleForFree/hasPart/isPremiumArticle, DOM gate markers (`paywall-hidden-content`, `o-premium-content`, `modalPayWall`), teaser endings trong feed, gate text ở cuối bài, heuristic độ dài so với `wordCount` khai báo.
- **Dọn dữ liệu đã đăng**: xoá `decoder-5d28b4e8`, `numerama-b86724d2`, `nikkei_xtech-0a1a7333` (JSON, SVG, originals); đánh dấu `removed` trong `state.seen` (reason `access-wall: …`).
- Sau khi loại: 28 nguồn, 5 khu vực (Mỹ 9, EU 5, Nhật 4, Hàn 6, Trung 4), 6 ngôn ngữ (en, de, es, ja, ko, zh).
- Pipeline: lỗi gate → `state.seen[url].status='skipped'`, `accessWall:true`, `reason` prefix `access-wall`; xoá sạch JSON/SVG/originals của bài bị bỏ.

## Phase 13 — Giao diện (theme combobox, theo yêu cầu B)
- Combobox `<select id="theme-select">` trong utility bar (label "Giao diện"), lưu `localStorage['ai-news-daily:theme']`, script inline trong `<head>` apply `data-theme` trước khi vẽ để không nháy màu; font theme chỉ tải khi dùng (`#theme-fonts`).
- 4 giao diện (chi tiết bảng trong `design.md` §7):
  1. `broadsheet` — **Nhật báo** (mặc định): giấy ấm, Newsreader + Be Vietnam Pro, đỏ báo chí; lead 7/5 + danh sách đánh số, ticker, sidebar phải sticky.
  2. `midnight` — **Đèn đêm**: nền xanh đen `#0d1424`, chữ kem, accent vàng đồng `#e2b65f`; Playfair Display + Inter; lead 1 cột full-width, side list thành lưới 3 cột thẻ `surface`, ticker viền vàng, panel/card tối bo 12–14.
  3. `magazine` — **Tạp chí**: nền trắng ngà `#faf7f2`, accent indigo `#4f46e5` + teal `#0f766e`, bo tròn lớn 12–22; Fraunces + Plus Jakarta Sans; hero tràn viền trong card, mosaic 2 cột cho "Nổi bật khác", card "Mới nhất" viền trên 3px màu chuyên mục, tabs dạng pill.
  4. `terminal` — **Kỹ thuật**: nền xám xanh nhạt `#eef1f5` + lưới blueprint, accent xanh dương `#1d4ed8`, vuông góc 0px; Space Grotesk + IBM Plex Mono; sidebar chuyển sang **trái** (`grid-template-areas: "side main"`, 300px, sticky), ẩn ảnh card/story-row (text-first), số mono xanh.
- Mỗi theme đổi đồng thời **bố cục** (grid/order/typography) + **màu** (token override) + **phông chữ**; áp cho mọi view; `meta[name=theme-color]` đổi theo; live region thông báo khi đổi.
- Pipeline hardening: `writeJsonAtomic` retry 10 lần khi Windows khoá file tạm thời (EPERM/EBUSY/EACCES — `serve www`/antivirus), fallback ghi in-place; `tidyTranslatedText` chuẩn hoá dấu ngoặc kép Google Translate (``…'' → “…”, "" → ").

## Phase 14 — Minh họa theo nội dung + Tóm tắt nhanh (theo yêu cầu C)
- **Minh họa phù hợp nội dung chính** (`scripts/ai-news-daily/illustrate.mjs`):
  - `analyzeSubject` chấm điểm scene theo regex từ khóa trên `title + dek + text` (+ category tie-break); 14 scene: `crypto, health, law, media, chat, money, chip, society, robot, security, model, policy, cloud, generic`.
  - `buildIllustration` vẽ motif theo scene + badge ngôn ngữ + chip nhãn chủ đề + 2 keyword chip + dòng `TRỌNG TÂM · <nhãn>`.
  - Pipeline lưu `illustration: {scene, label, keywords}` vào article JSON + manifest summary; caption ghi chủ đề; `--refresh-illustrations` vẽ lại toàn bộ bài cũ (không đổi edition/lastScanAt).
  - Kết quả 13 bài hiện tại: security 2, law 2, media 2, education 1, crypto 1, health 1, chat 1, money 1, chip 1, society 1 (10 scene khác nhau).
- **Nút ẩn/hiện Tóm tắt nhanh** (`.quick-brief`, `app.js` + `styles.css`):
  - `buildQuickBrief(full)`: lead = dek (fallback đoạn đầu); tối đa 4 bullet = câu đầu các đoạn `<p>` ≥ 50 ký tự (bỏ figure/table/aside), dedupe chuẩn hoá với dek + nhau, cắt ~190 ký tự.
  - Markup giữa `.article-head` và `.article-hero`: tiêu đề `Tóm tắt nhanh` + `#quick-brief-toggle` (`aria-expanded="false"`, `aria-controls="quick-brief-panel"`) + `#quick-brief-panel hidden`.
  - `bindQuickBrief()`: click/Enter/Space đảo trạng thái, nhãn "Hiện tóm tắt" ↔ "Ẩn tóm tắt", chevron xoay, class `.is-open`, `announce()`; **mặc định ẩn** mỗi lần mở bài.
  - CSS base `.quick-brief*` + override cho từng theme (midnight/magazine/terminal) — xem `design.md` §8.

## Phase 15 — Sắp xếp lại vị trí chọn giao diện + theme "Huyền bí · Vũ trụ" (theo yêu cầu D)
- **Vấn đề (ảnh người dùng gửi):** combobox "Giao diện" nằm chen giữa ngày xuất bản và "Cập nhật …" trên utility bar; ở 375px thanh này xuống 4 dòng, cụm công cụ bị lẫn với metadata.
- **Quyết định vị trí:** chuyển `.theme-picker` (+ `#theme-select` giữ nguyên id/label "Giao diện") sang **cuối thanh chuyên mục sticky** (`.topicbar-inner > .topicbar-tools`, có vạch ngăn dọc). Utility bar chỉ còn metadata: ngày (trái) — cập nhật + chip ngôn ngữ (phải); ở ≤680px chip xuống dòng 2 gọn còn 2 dòng. Thanh chuyên mục sticky nên đổi giao diện luôn với tới được khi cuộn đọc bài; label + select vẫn hiển thị đủ ở 375/768/1280 (≤680: label nhỏ phía trên select).
- **Theme thứ 5 `cosmos` — "Huyền bí · Vũ trụ":** nền vũ trụ `#070b1a` + tinh vân tím/xanh + sao lấp lánh (CSS gradients), accent tím tinh vân `#c9a6ff` + vàng sao `#f2d68a`; font **Cormorant Garamond** (display) + **Manrope** (UI) + IBM Plex Mono — cả hai đều có subset `vietnamese` trên Google Fonts (đã loại `Outfit`/`Sora`/`Jost`/`DM Sans` vì thiếu subset tiếng Việt; đã kiểm tra glyph tiếng Việt render hoàn toàn bằng Cormorant Garamond qua CDP `CSS.getPlatformFontsForNode`, không fallback); lead 1 cột **căn giữa** kiểu "đài quan sát" với ảnh **16:9 bo 26** (giữ đủ nhãn minh họa, không crop), "Nổi bật khác" 3 thẻ chỉ chữ với số serif nghiêng vàng, home body 1 cột + `.home-side` 3 panel kính, `latest-grid` **4 cột** (đủ 4 thẻ PAGE_SIZE thành 1 hàng; ≤1180: 2 cột, ≤680: 1 cột), tabs gạch chân sao băng phát sáng, bài viết 1 cột căn giữa + side 2 cột tĩnh, quick-brief kính bo 20. Font chỉ tải khi chọn theme (`#theme-fonts`), lưu `localStorage['ai-news-daily:theme']`. Select/option của picker được style lại theo nền từng theme (kể cả midnight/magazine/terminal/cosmos).

## Phase 16 — Nạp bản giao diện nâng cấp `ai-thoi-dai-premium` (yêu cầu người dùng 27/12/2026)
- **Đọc & so sánh:** `www/ai-news-daily/ai-thoi-dai-premium/` gồm `index.html` + `app.js` (hash giống hệt bản chính) và `styles.css` dài hơn 328 dòng — block **"AI THỜI ĐẠI — PREMIUM UI REFRESH"** ở cuối file, chỉ là compatibility layer CSS (không đổi id/route/JS render).
- **Nạp:** copy `ai-thoi-dai-premium/styles.css` vào `www/ai-news-daily/styles.css`, giữ nguyên block premium; bổ sung section **"Premium layer — integration fixes"** sau block premium để xử lý 2 hồi quy mobile: premium ẩn `.theme-picker-label` ở ≤680px (label "Giao diện" mất) và căn giữa utility bar làm 3 dòng 69px (vượt ngưỡng 62px); sửa thành label xếp trên select, utility bar 2 dòng trái 50–52px, select 154px/28px/10.5px; tagline broadsheet/cosmos không rớt chữ/tách sao.
- **Chuẩn hoá hình học premium (giữ theme identity):** card/panel magazine 18px, terminal 8px không bóng, cosmos 18px giữ gradient kính; midnight giữ 14px + viền trắng mờ; ticker cosmos nền `rgba(5,9,24,.92)`. Cập nhật e2e tương ứng (magazine 18px, terminal 8px, cosmos card/panel 18px).
- **Tài liệu:** `design.md` §7 cập nhật bảng theme + thêm §10 mô tả premium layer & integration fixes.

## Files
- Mới: `scripts/ai-news-daily/*.mjs` (gồm `access.mjs`), `scripts/ai-news-daily/README.md`, `www/ai-news-daily/{index.html,styles.css,app.js,data/**,assets/**}`, `.github/workflows/ai-news-daily.yml`, `tests/e2e/ai-news-daily.spec.ts`
- Tham chiếu (người dùng cung cấp, giữ nguyên): `www/ai-news-daily/ai-thoi-dai-premium/`
- Sửa nhẹ: `package.json`, `package-lock.json`, `www/index.html` (card + copy 28 nguồn), `www/serve.json` (rewrite)

## Rủi ro & giảm thiểu
- Feed chặn CI/datacenter → 28 nguồn free đã kiểm chứng, timeout + retry, lỗi nguồn không làm fail run.
- Google Translate rate-limit → concurrency 4 + retry backoff + cache; có LLM key thì ưu tiên LLM.
- Nguồn trộn free/paywall → `access.mjs` gate detection + ghi `skipped` + `accessWall:true` vào state; không đăng lại.
- Bài bị cắt preview → heuristic textLength vs JSON-LD wordCount (ngôn ngữ Latin) + gate text cuối bài.
- Ảnh gốc hotlink/hỏng → tải local, giới hạn 10 ảnh/bài, 6MB/ảnh; ảnh lỗi frontend có fallback.
- Nội dung độc hại từ nguồn (XSS) → sanitize allowlist trước và sau dịch; chỉ render HTML đã sanitize.
- Trùng bài giữa các nguồn → URL canonical + titleKey + `seen`.
- Tràn ngang mobile → test 375px cho cả 5 giao diện (đo `scrollWidth - innerWidth` ≤ 2), overflow-x auto cho nav/bảng; tab chuyên mục cuộn trong `.topicbar` để `.topicbar-tools` (picker) luôn nằm gọn trong viewport.
- Theme gây nháy màu/nháy font → inline script apply `data-theme` trước CSS; font mới chỉ tải khi dùng.
- Theme làm vỡ mobile → override bố cục bọc trong `@media` riêng, test 375/768/1280.
- Windows khoá file khi ghi JSON (serve/antivirus) → `writeJsonAtomic` retry + fallback in-place.

## Verify checklist (đã chạy 27/12/2026)
- [x] `node --check` toàn bộ `scripts/ai-news-daily/*.mjs` + `www/ai-news-daily/app.js` → OK
- [x] `--dry-run --max 4`: 28/28 feed OK, 4 ứng viên / 4 vùng, không ghi file
- [x] Chạy thật lần 2 `--max 4`: 4 bài mới (itmedia_ai, techcrunch, qbitai, aitimes) → **edition 2** (prev 1), `lastScanAt` 26/12 19:43Z → **27/12 04:41Z**, 13 bài, `seen` 21 (published 13, removed 3, skipped 5), 0 bài trùng; kr36/yonhap bị bỏ do không trích xuất được thân bài (`skipped` ghi state)
- [x] `--refresh-illustrations`: 13/13 SVG dựng lại theo subject, 10 scene khác nhau
- [x] `npx playwright test tests/e2e/ai-news-daily.spec.ts` → **7/7 pass** (home/topic/article, deep link + back/forward, 4 theme layout/màu/font + persistence + font on-demand, quick brief ẩn mặc định + click + Enter, responsive 4 theme × 375/768/1280, data guarantees)
- [x] Probe Playwright riêng (4 theme × 3 viewport): overflow home/topic/article = **0px**, console errors = 0, theme persist sau reload, `#theme-fonts` chỉ có ở midnight/magazine/terminal
- [x] Screenshots 4 giao diện × 375/768/1280 (home, mid, footer, topic, article closed/open/body/bottom): `C:\Users\nguye\AppData\Local\Temp\opencode\theme-shots\`
- [x] Regression: `ai-news.spec.ts` (4), `status.spec.ts` (5), `responsive.spec.ts` (11), `workflows-guard.spec.ts` (1), `hooks-integrity.spec.ts` (2), `slop-check.spec.ts` (5) → **28/28 pass**
- [x] Audit dữ liệu: JSON hợp lệ, không orphan/tmp, SVG + originals HTTP 200, không còn nguồn/bài paywall trong manifest/state; copy "40 nguồn" đã đổi thành "28 nguồn"
- [ ] (tuỳ chọn) `eval-gate` / `slop-check` toàn repo — không bắt buộc cho phần mới
- [x] Phase 15 — `node --check` `app.js` + `scripts/ai-news-daily/*.mjs` → OK
- [x] Phase 15 — `npx playwright test tests/e2e/ai-news-daily.spec.ts` → **7/7 pass** (thêm: `#theme-select` + label nằm trong `.topicbar-tools` ở cuối thanh sticky, không còn trong `.utility-bar`; cosmos theme/màu/meta/fonts/lead căn giữa/lead-grid 1 cột/ảnh 16:9 bo 26/side-list 3 cột ẩn thumb/latest-grid 4 cột/home-side 3 panel kính; cosmos trên trang bài 1 cột căn giữa + side 2 cột tĩnh + quick-brief kính bo 20; mọi theme × 375/768/1280 picker + label hiển thị trong viewport, utility bar ≤ 42px desktop / ≤ 62px mobile)
- [x] Phase 15 — Probe Playwright 5 theme × 3 viewport (15 tổ hợp): overflow home/topic/article = **0px**, console errors = 0, persist sau reload, `#theme-fonts` đúng 1 link cho 4 theme phụ / không có ở broadsheet, picker `inTools:true, inUtility:false, labelVisible:true`, right ≤ 1256/744/359 (trong viewport), utility bar 1 dòng ở 768/1280 và 2 dòng ở 375
- [x] Phase 15 — Screenshots 5 giao diện × 375/768/1280 (home, mid, footer, topic, article closed/open/body/bottom) + `report.json`: `C:\Users\nguye\AppData\Local\Temp\opencode\theme-shots\`
- [x] Phase 15 — Regression 28/28 pass (`ai-news` 4, `status` 5, `responsive` 11, `workflows-guard` 1, `hooks-integrity` 2, `slop-check` 5) + `final-audit.mjs` → **AUDIT OK** (edition 2, 13 bài, 28 nguồn, HTTP 200)
- [x] Phase 16 — Đã nạp premium layer từ `ai-thoi-dai-premium/styles.css` + integration fixes mobile (label picker hiển thị, utility 2 dòng 50–52px, tagline không rớt chữ) → `npx playwright test tests/e2e/ai-news-daily.spec.ts` **7/7 pass**, regression **28/28 pass**, probe 5 theme × 3 viewport overflow **0px** / console errors **0** / labelVisible **true** / utility 2 dòng ở 375, `final-audit.mjs` **AUDIT OK**, screenshots mới trong `theme-shots/`

## Phase 17 — Lưu 721 bài gốc 3 tháng chưa dịch + hiển thị trên trang chủ (yêu cầu F, 28/12/2026)
- **Bối cảnh:** người dùng không hài lòng chất lượng Google Translate; yêu cầu trước mắt lưu toàn bộ bài AI trong 90 ngày gần nhất ở dạng **nguyên bản chưa dịch** và hiển thị trên trang chủ; nghiên cứu công cụ dịch chính xác hơn ở bước sau.
- **Probe:** 28 nguồn × `maxItems: 200`, cutoff 90 ngày → 1.150 bài trong 90 ngày, 1.133 chưa thấy, **721 bài đủ điều kiện AI** (0–1 tuần: 364, 1–2 tuần: 46, 2–4 tuần: 75, 4–8 tuần: 171, 8–13 tuần: 65; theo tháng 12: 454, 11: 171, 10: 91, 9: 5). Probe kích thước: ~1,9MB HTML feed + 0,14MB summary cho 743 bài (maxItems 400), 224 bài có thân ≥450 ký tự, 105 bài không có summary.
- **Quyết định kiến trúc:**
  - Script riêng `scripts/ai-news-daily/ingest-raw.mjs` (+ `npm run news:raw`), **không gọi translator**, không tải trang bài, không tạo minh họa/local images: chỉ đọc feed (maxItems 200), cutoff `now - 90d` bỏ qua `lastScanAt`, lọc AI + dedupe URL/titleKey + `state.seen`, lưu từng bài vào `data/articles/<id>.json` với `untranslated: true`, `translation.status: 'pending'`, sanitize HTML bằng `sanitizeArticleHtml` + `stripTailChrome` (fallback summary nếu feed không có thân).
  - Manifest: giữ nguyên `articles` = 13 bài đã dịch (lead/side/ticker/topic giữ nguyên); thêm mảng `rawArticles` (summary gọn cho thẻ trang chủ) + metadata `raw` (`windowDays`, `cutoff`, `count`, `languages`, `regions`, `sources`, `withBody`, `summaryOnly`, `backfilledAt`); `stats.rawArticles`, `stats.totalItems`, `stats.activeSources` gộp; **không tăng `edition.number`**.
  - State: `state.seen[urlKey]` status `'raw'` (pipeline ngày sau không đăng trùng / không dịch Google Translate các bài này), `state.rawBackfillAt`, thêm run `mode: 'raw-backfill'` vào `runs`; **không đổi `lastScanAt`** của ấn phẩm dịch.
  - Pipeline thường: heal state từ `manifest.rawArticles` (status `raw`) và giữ nguyên `rawArticles`/`raw` khi `updateManifest` — không làm mất kho gốc ở lần chạy sau.
  - Trang chủ: section mới `.raw-section` ("Bản tin gốc · 3 tháng gần nhất") đặt dưới `.home-body` (full width): tiêu đề + số bài + mô tả "chưa qua dịch máy", chip lọc ngôn ngữ (Tất cả/EN/日本語/한국어/中文/DE/ES), lưới thẻ text-first 3/2/1 cột, phân trang "Xem thêm 12 bài" + tiến độ hiển thị; **không render 700+ thẻ cùng lúc**. Thẻ có badge ngôn ngữ + "Chưa dịch", tiêu đề + tóm tắt nguyên văn (`lang`/`dir="auto"`), nguồn, thời gian, chuyên mục, link bài gốc.
  - Trang bài gốc (`#/bai/<id>`): `paintRawArticle` riêng — không có quick-brief/hero minh họa; banner "Bài gốc chưa dịch" + nút "Đọc bài gốc", tiêu đề/tóm tắt/thân bài giữ nguyên ngôn ngữ gốc (`lang`, `dir="auto"`), about-box "Thông tin bài gốc" (trạng thái Chưa dịch), sidebar "Bài gốc" ghi rõ nguyên bản; bài dịch vẫn dùng `paintArticle` + quick-brief như cũ.
  - Header/sidebar: "Cập nhật" lấy mốc mới nhất giữa `lastScanAt` và `raw.backfilledAt`; mast-note/sidebar hiển thị số bài dịch + bài gốc; nguồn hoạt động tính trên cả kho gốc.
  - Workflow `ai-news-daily.yml`: thêm input `raw_backfill` + `raw_days` (mặc định 90), validate thêm `rawArticles`.
- **Kiểm chứng:** `npx playwright test tests/e2e/ai-news-daily.spec.ts` (thêm test kho gốc: hiển thị, lọc ngôn ngữ, xem thêm, mở bài gốc với notice/lang/no quick-brief; data test kiểm tra 700+ raw JSON `untranslated/pending`, không minh họa, có trong `state.seen`) → regression 28/28 → probe 5 theme × 3 viewport overflow ≤2px, không lỗi console → `final-audit.mjs` → screenshots.
- **Sau đó:** nghiên cứu công cụ dịch chính xác hơn (báo cáo riêng, chưa tích hợp).
- **Kết quả thực hiện (28/12/2026):** `ingest-raw.mjs` chạy thật: lần đầu 718 bài (`--max-items 200`, `--since 2026-09-27T17:00:00Z`), dry-run phát hiện thêm 38 bài OpenAI/QbitAI/CIO Korea nằm ngoài 200 item đầu → chạy bổ sung `--max-items 350` → **756 bài gốc chưa dịch** từ 28 nguồn, 6 ngôn ngữ (en 511 · ko 114 · ja 70 · zh 41 · de 15 · es 5); 628 bài có thân feed + 19 tóm tắt + 109 chỉ tiêu đề; **0 lần gọi translator**. `manifest.articles` vẫn 13 bài dịch, `edition.number = 02` không đổi; `state.seen` 777 entries (13 published + 756 raw + 3 removed + 5 skipped); manifest ~0,87MB. (Số 756 thay cho ước tính 721 vì feed đã cuộn thêm bài mới và tăng độ sâu đọc OpenAI lên 350 item để gom trọn 90 ngày.)
- **Kiểm chứng UI:** block CSS "RAW ARCHIVE" cuối `styles.css`; probe 5 theme × 8 view (home 375/768/1280, raw EN 1280, raw JA/none 375/768) = 40 tổ hợp: 0 tràn ngang, 0 lỗi console; ảnh chụp lưu ở `C:\Users\nguye\AppData\Local\Temp\opencode\raw-shots\`.

## Phase 18 — Dịch dần kho bài gốc trong chat + promote (yêu cầu G, 28/12/2026)

- **Quyết định người dùng:** không tự động hoá dịch; dịch dần từng lô ngay trong phiên chat OpenCode bằng model miễn phí đang dùng (DeepSeek V4.1 Flash 1214 Free), áp vào site sau mỗi lô. Ghi tại `.agent/plans/ai-news-daily/translation-tools-research.md` §9 (cập nhật §8); không sửa `translate.mjs`.
- **Công cụ:** `scripts/ai-news-daily/apply-translations.mjs` (`npm run news:apply-translations`, `:status`): nhận batch JSON ngoài repo (`{ batch, engine, articles: [{ id, title, dek, category?, bodyHtml }] }`), chỉ promote bài `untranslated: true` (hoặc cập nhật lại bài `mode: 'chat'`), chặn ghi đè 13 bài legacy; validate thân ≥ 40 ký tự & ≥ 35% bài gốc, giữ đủ link gốc, ảnh phải có trong bài gốc; sanitize allowlist; tải ảnh về `assets/originals/<id>/` (tối đa 24, fallback URL gốc), dựng SVG bằng `illustrate.mjs`; ghi article JSON + manifest + state atomic.
- **Hợp đồng dữ liệu mới:** `manifest.raw` giữ mốc gốc bất biến `originalCount: 756`, `originalSources: 28`, `originalSourceIds`, `originalLanguages` (6), `originalRegions`; thêm `addedCount` (bài get thêm sau đợt đầu) và `translatedCount` (bài đã dịch, xóa khỏi danh sách chờ); bất biến **`rawArticles.length + translatedCount === originalCount + addedCount`**, `stats.totalItems === archiveTotal + 13`; `raw.count/withBody/summaryOnly/noContent/languages/regions/sources` = phần còn lại. `state.seen[url]`: `raw` → `published`, bỏ `untranslated`, thêm `promotedAt`/`promotedBatch`; `state.runs` + `edition` không đổi. Bài promote cùng `id`, `translation.mode: 'chat'` + `engine` + `batch` + `translatedAt`, minh họa chủ đề như bài dịch thường.
- **Quy trình người dùng chốt (28/12/2026):** get bài → đưa vào danh sách chờ → dịch dần; **bài đã dịch bị xóa khỏi danh sách chờ** (không hiện lại ở kho gốc hay bị get lần sau thêm lại). Sửa `buildRawMeta` trong `ingest-raw.mjs` để lần get sau không ghi đè mốc gốc: giữ `originalCount`/`originalSources`/`originalSourceIds`/`originalLanguages`/`originalRegions`, tăng `addedCount`, giữ `translatedCount`; `apply-translations.mjs` tăng `translatedCount` mỗi bài promote và in tiến độ 3 bộ đếm; `--status` hiển thị “Kho gốc đợt đầu · đã get thêm · tổng từng có · danh sách chờ còn lại”.
- **Test:** `tests/e2e/ai-news-daily.spec.ts` dùng bất biến `rawArticles.length + raw.translatedCount === raw.originalCount + raw.addedCount` (nguồn gốc 28, ngôn ngữ gốc 6, `totalItems === archiveTotal + 13`), kiểm tra 13 bài legacy còn nguyên, bài `mode: 'chat'` có minh họa/engine/batch/originalUrl, id dịch–gốc rời nhau, `state.seen` promoted đúng.
- **Batch 001 (đã áp):** `ifanr-bda5f1e8` (zh, Claude Opus 5.6 thử nghiệm video, 2.838 từ, 14/21 ảnh local, chủ đề media), `tmtpost-cbe0a5b6` (zh, DDR5/HBM, chip), `kr36-c2cbc0ac` (zh, KUKA × Heyi Precision, robot; ảnh 36Kr 403 → giữ URL gốc), `venturesquare-5aa9ebbc` (ko, SGA Solutions Zero Trust, security). Kết quả: 13 → **17 bài dịch**, kho gốc **752/756** (de 15 · en 511 · es 5 · ja 70 · ko 113 · zh 38).
- **Còn lại:** các lô tiếp theo dịch dần trong chat (ưu tiên bài mới có thân dài); không đổi UI/CSS nên không cần probe theme lại (bài promote render bằng `paintArticle` hiện có).
- **Kiểm chứng (đã chạy 28/12/2026):**
  - `node --check scripts/ai-news-daily/apply-translations.mjs` + `pipeline.mjs` → OK.
  - `apply-translations --dry-run --verbose` → 4/4 promote hợp lệ; chạy thật → `promoted 4 · updated 0 · failed 0`, tổng 17 bài dịch, còn 752/756 bài gốc.
  - `npx playwright test tests/e2e/ai-news-daily.spec.ts` → **8/8 pass** (gồm data test mới: mốc gốc 756/28 nguồn/6 ngôn ngữ, `rawArticles.length + raw.translatedCount = 756`, 13 bài legacy nguyên vẹn, 4 bài `mode: 'chat'` có minh họa/engine/batch/URL gốc, `state.seen` promoted đúng; raw UI vẫn lọc/xem thêm/mở bài gốc bình thường với 752 bài).
  - Probe Playwright 4 bài promote + home × 375/768/1280 = **15 view OK**: hero SVG tải được, thân bài 3.777–13.043 ký tự, 0 console error, 0 tràn ngang, không còn banner "chưa dịch", có Tóm tắt nhanh; ảnh chụp `C:\Users\nguye\AppData\Local\Temp\opencode\promoted-shots\`.
  - **Bug phát hiện & sửa:** bài `kr36-c2cbc0ac` (3 ảnh 36Kr bị 403 → giữ URL gốc → fallback "Không tải được ảnh") tràn ngang 32px ở 375px vì `.article-body .img-fallback` có `min-height: 220px` + `aspect-ratio: 16/9` ép min-width 391px. Sửa rule trong `www/ai-news-daily/styles.css` + bản `ai-thoi-dai-premium/styles.css`: bỏ `min-height`, thêm `width: 100%; max-width: 100%; min-width: 0;` → probe lại 15/15 OK, overflow 0.
  - Regression (`ai-news`, `status`, `responsive`, `workflows-guard`, `hooks-integrity`) → 22/23 pass; 1 fail `ai-news.spec.ts › search filters results` của trang cũ `www/ai-news/` (grid ẩn khi tìm "AI" trả rỗng, lỗi flaky có sẵn không liên quan, chạy riêng 4/4 pass; không sửa trang cũ).
- **Chu kỳ get → chờ → dịch (28/12/2026 22:16 VN):** chạy thật `npm run news:raw -- --max-items 350`: 28/28 feed OK, 1.389 item, 750 đã seen (gồm 4 bài đã dịch), 2 bài mới đủ điều kiện (`ieee-2d95b016` en, `yonhap-bf38e227` ko) → `rawArticles: 752 → 754`, `addedCount: 0 → 2`, `translatedCount: 4`, `originalCount: 756`, `totalItems: 771`, `state.seen`: 754 raw + 17 published. `state.rawBackfillAt` = `2026-12-28T15:16:23.544Z` (22:16:23 VN); lần dịch pipeline chính gần nhất `state.lastScanAt` = `2026-12-27T04:41:24.874Z` (11:41 27/12 VN).
  - **Bug phát hiện & sửa:** feed Yonhap có summary placeholder `"·"` → `yonhap-bf38e227` bị lưu `contentSource: 'summary'` với `bodyHtml: "<p>·</p>"` (8 ký tự) → test fail. Thêm `isMeaningfulSummary()` trong `ingest-raw.mjs` (≥10 ký tự chữ/số sau khi bỏ dấu câu/khoảng trắng; summary rỗng → `contentSource: 'none'`, `bodyHtml: ''`, `dek` fallback title), sửa lại bài đã lưu + `manifest.raw` counters (`withBody 625 · summaryOnly 19 · noContent 110`). Chạy lại `npx playwright test tests/e2e/ai-news-daily.spec.ts` → **8/8 pass**.
