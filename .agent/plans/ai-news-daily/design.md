# Design — AI Thời Đại

## 1. Vibe
**Modern Broadsheet** — nhật báo giấy đương đại: nền giấy ấm, mực đen, đường kẻ mảnh, serif giàu cá tính, tiếng Việt là nhân vật chính. Không dùng giao diện dashboard/card bo tròn kiểu SaaS; không gradient tím AI sáo rỗng.

## 2. Design tokens
- **Paper**: `--paper: #F4EFE5`, `--paper-deep: #EAE3D5`, `--surface: #FFFCF6`, `--ink: #181512`, `--ink-soft: #4E463D`, `--muted: #766C60`, `--rule: #D6CCBC`, `--rule-strong: #181512`.
- **Accent**: `--accent: #B3261E` (đỏ son — tin nóng, active, drop cap), `--accent-ink: #7C1813`; `--link: #1E4F7A`.
- **Topic**:
  - `models` Mô hình & Nghiên cứu — `#5B45C9` (indigo)
  - `products` Sản phẩm & Ứng dụng — `#0B7285` (teal)
  - `bigtech` Big Tech & Thị trường — `#A15C07` (amber)
  - `policy` Chính sách & An toàn — `#B3261E` (đỏ)
  - `society` Xã hội & Văn hoá — `#4A6B1F` (olive)
- **Typography**:
  - Masthead: `Newsreader` 700/800 (serif, hỗ trợ tiếng Việt), letter-spacing -0.02em.
  - Headline/body bài báo: `Newsreader` 500–700.
  - UI/label/meta: `Be Vietnam Pro` 400–700 (sans, hỗ trợ tiếng Việt).
  - Số báo/mã nguồn: `IBM Plex Mono` hoặc `ui-monospace`.
- **Spacing**: thang 4/8px; container 1240px; padding ngang 24px desktop, 16px mobile.
- **Radius**: gần như vuông (2–4px) cho ảnh/card; nút pill cho topic chip; không bo tròn quá mức.
- **Shadow**: gần như phẳng, dùng đường kẻ + paper layer; shadow nhẹ cho sticky nav / modal.

## 3. Layout
### Masthead (mọi trang)
- Utility bar trên: ngày tháng tiếng Việt · "Cập nhật lần cuối: …" · chip ngôn ngữ nguồn (EN · 中文 · 日本語 · 한국어 · DE/FR/ES/IT).
- Masthead 3 cột: trái "SỐ … · ẤN PHẨM SỐ", giữa `AI Thời Đại` + tagline "Nhật báo trí tuệ nhân tạo · Dịch từ 30 nguồn quốc tế", phải "Bản tin của bạn · 09:00 GMT+7" + nút "Về trang chủ" khi ở bài viết.
- Đường kẻ đôi dưới masthead kiểu báo giấy.

### Topic bar (sticky)
- `Trang nhất` + 5 chủ đề với count; active = gạch chân đỏ 3px + chữ đậm; hover = nền giấy đậm nhẹ. Mobile cuộn ngang, snap, không wrap; có arrow buttons (ẩn trên desktop nếu đủ chỗ).
- `role="tablist"` với roving tabindex + ArrowLeft/Right/Home/End; click cập nhật hash `#/chu-de/<id>`; "Trang nhất" là `#/`.

### Home
- **Lead**: 12-col grid. Trái 7 cột: ảnh lớn 16:10 (SVG minh họa), kicker chủ đề + thời gian đọc, headline 56–72px, dek, meta nguồn (cờ/mã vùng, tên nguồn, giờ đăng, "Dịch từ tiếng Nhật"). Phải 5 cột: tiêu đề mục "Nổi bật khác" + 3 bài xếp dọc có số thứ tự lớn, thumbnail vuông 96px, headline 20–24px, đường kẻ phân cách.
- **Dòng thời sự**: dải ticker mảnh dưới lead (3–4 tiêu đề mới nhất, ngăn bởi dấu chấm đỏ) — chỉ desktop, mobile ẩn hoặc cuộn ngang.
- **Mới nhất + sidebar**: trái 8 cột: lưới 2 cột card bài mới (ảnh 16:10, kicker, headline 26px, dek 2 dòng, meta) cho 4 bài đầu, sau đó danh sách hàng ngang (thumb 168×112 + text) cho các bài còn lại. Nút "Xem thêm" hiển thị dần nếu > 8 bài.
- Sidebar phải 4 cột (sticky desktop):
  1. "Nguồn quốc tế": 5 nhóm vùng với số lượng nguồn + tên nguồn tiêu biểu; tổng số nguồn.
  2. "Quy trình bản tin": 4 bước Quét → Dịch → Tạo ảnh → Đăng; `Lần quét gần nhất`, số bài, số nguồn.
  3. "Chủ đề": danh sách chủ đề + count, click filter.

### Topic view (`#/chu-de/<id>`)
- Tiêu đề chuyên mục lớn + mô tả + count; bài đầu tiên dạng feature ngang (ảnh trái 7 cột, chữ phải 5 cột); còn lại lưới card 2–3 cột. Empty state nếu chưa có bài.
- URL/title cập nhật; back về Trang nhất; focus chuyển tới heading chính; scroll top.

### Article view (`#/bai/<id>`)
- Breadcrumb + kicker + headline 44–64px + dek 22px + meta (nguồn, tác giả, giờ đăng, thời gian đọc, ngôn ngữ gốc).
- Hero illustration full-width (max 1080px, 16:9, radius 2px) + caption "Hình minh họa tự tạo bởi AI Thời Đại".
- Body 760px serif 19–20px/1.8, drop cap đỏ cho đoạn đầu; h2 30px, h3 23px; blockquote viền trái đỏ + chữ nghiêng; ul/ol chuẩn; figure ảnh gốc full-width trong cột + figcaption; bảng cuộn ngang; a gạch chân màu link.
- Sidebar phải (desktop): "Cùng chuyên mục" 3 bài + card "Nguồn gốc" (tiêu đề gốc, tên nguồn, nút "Đọc bài gốc", ghi chú bản dịch + engine).
- Cuối bài: hộp "Về bài viết này" (nguồn, bản gốc, hình minh họa), "Bài liên quan" 3 card, nút "Lên đầu trang".
- Reading progress bar 2px đỏ dưới topic bar.

### Footer
- Masthead mini + mô tả + link (Trang chủ, AI News cũ, YUNIE STATUS, JSON).
- Nhóm nguồn theo vùng (đầy đủ tên, link gốc), ghi rõ "Bài dịch tự động — đọc bản gốc để đối chiếu".

## 4. Illustration system (SVG 1600×900)
- Nền giấy/màu chủ đề + lớp halftone dots + vòng cung/mảnh giấy; khối hình học lớn theo motif chủ đề:
  - models: quỹ đạo nơ-ron, node graph, vòng đồng tâm, tia sáng.
  - products: cửa sổ/lớp UI xếp tầng, con trỏ, lăng kính.
  - bigtech: cột tăng trưởng, chip vuông, khối skyline.
  - policy: cột trụ, cán cân trừu tượng, vòng bảo vệ.
  - society: bong bóng hội thoại, vòng người, trang báo.
- Mỗi bài: seed từ id + title → góc xoay, vị trí, màu nhấn khác nhau; badge ngôn ngữ `EN → VI`, `日本語 → VI`…; wordmark nhỏ "AI THỜI ĐẠI · MINH HỌA TỰ ĐỘNG".
- Không chứa tiêu đề dài trong ảnh (tránh vỡ chữ); vùng an toàn trung tâm để crop thumbnail.

## 5. States & Motion
- Loading: skeleton shimmer cho lead, grid, sidebar; article skeleton.
- Empty: thông điệp lịch sự + nút "Về trang nhất"; lỗi tải: thông báo + nút "Thử lại".
- Ảnh lỗi: `onerror` → nền paper + monogram chủ đề (không hiện icon vỡ).
- Hover card: ảnh scale 1.03, tiêu đề đổi màu accent, transition 200ms; active nhấn nhẹ.
- View transition: fade/translate 8px 220ms; tôn trọng `prefers-reduced-motion: reduce` (tắt animation, không smooth-scroll).
- Reading progress cập nhật bằng rAF; không layout thrash.

## 6. A11y
- Contrast ≥ 4.5:1 cho text; focus ring 2px accent + offset 2px; skip link; landmarks; alt cho mọi ảnh (minh họa: `Minh họa cho bài: <tiêu đề>`); nút icon có aria-label; topic tabs hỗ trợ bàn phím; vùng live thông báo khi đổi view; `lang="vi"`.
- Touch target ≥ 44px cho tab/button.
- `scroll-margin-top` cho heading khi jump; `aria-current` cho tab active.

## 7. Giao diện (theme) — 5 preset

Chọn qua combobox `#theme-select` đặt ở **cuối thanh chuyên mục sticky** (`.topicbar-inner > .topicbar-tools`, sau nút cuộn `#topic-next`, có vạch ngăn dọc; label "Giao diện"), apply bằng `html[data-theme="<id>"]`; script inline trong `<head>` đọc `localStorage['ai-news-daily:theme']` trước khi vẽ (không nháy màu), `app.js` giữ đồng bộ select + `meta[name=theme-color]` + link font động `#theme-fonts` (chỉ tồn tại khi theme có font riêng). Mọi biến màu đi qua token trong `:root` để theme chỉ cần override token + layout. Utility bar chỉ còn metadata (ngày — cập nhật — chip ngôn ngữ). Ở ≤680px `.topicbar-tools` giữ label nhỏ phía trên select, tab chuyên mục cuộn ngang trong `.topicbar` nên trang không tràn.

| | `broadsheet` — Nhật báo (mặc định) | `midnight` — Đèn đêm | `magazine` — Tạp chí | `terminal` — Kỹ thuật | `cosmos` — Huyền bí · Vũ trụ |
|---|---|---|---|---|---|
| Nền / mực / accent | giấy ấm `#f4efe5`, mực `#181512`, đỏ son `#b3261e` | xanh đen `#0d1424`, kem `#f4ecdc`, vàng đồng `#e2b65f`, surface `#16223b` | trắng ngà `#faf7f2`, mực tím `#191622`, indigo `#4f46e5` + teal `#0f766e` | xám xanh `#eef1f5`, mực `#0b1220`, xanh điện `#1d4ed8`, nền lưới blueprint | vũ trụ `#070b1a`, mực tím trắng `#f2edff`, tinh vân tím `#c9a6ff` + sao vàng `#f2d68a`, nền sao lấp lánh (CSS gradients) |
| Phông chữ | Newsreader + Be Vietnam Pro + IBM Plex Mono | **Playfair Display** + Inter + IBM Plex Mono | **Fraunces** + Plus Jakarta Sans + IBM Plex Mono | **Space Grotesk** (cả serif & sans) + IBM Plex Mono | **Cormorant Garamond** + Manrope + IBM Plex Mono (cả hai đều có subset `vietnamese`) |
| Bo góc | 12–16px (card 16) | 14px card tối | 18px card bo lớn | 8px góc vát nhẹ (phẳng, không bóng) | 18–26px kính mờ (card/panel 18, lead 26) |
| Lead | 2 cột ~1.7/1, ảnh 16:9 bo 20 | 1 cột full-width, ảnh 16:8, tiêu đề 800 | 1 cột full-bleed card bo 22, ảnh 21:9, nút pill mực | 1 cột, ảnh 16:8, tiêu đề 700 tracking hẹp | 1 cột **căn giữa** kiểu "đài quan sát", ảnh 16:9 bo 26 viền tím + quầng sáng, chữ gradient tinh vân ở masthead |
| "Nổi bật khác" | danh sách dọc đánh số, thumb trái | lưới 3 cột thẻ `surface` (thumb → số vàng mono → nội dung) | mosaic 2 cột thẻ bo 16 viền trên 3px màu chuyên mục; bài đầu span 2 cột | lưới 3 cột không ảnh, số mono xanh, kẻ dọc giữa các cột | lưới 3 cột thẻ kính, **chỉ chữ**, số serif nghiêng vàng `#f2d68a` cỡ lớn (≤860: 1 cột) |
| Home body | 8/4, sidebar phải sticky, panel giấy | 1 cột; `.home-side` lưới 3 panel `surface` viền trên vàng | 1 cột; `.home-side` lưới 3 panel bo 18 bóng mềm | **sidebar trái 300px** (grid-areas `"side main"`), sticky | 1 cột; `.home-side` lưới 3 panel kính bo 18 (≤1080: 2 cột, panel cuối span 2; ≤680: 1 cột) |
| Card "Mới nhất" | thẻ giấy bo 16 viền mảnh, bóng nhẹ, hover nhấc 4px | thẻ `surface` bo 14 viền trên vàng | thẻ trắng bo 18 viền trên 3px màu chuyên mục, bóng mềm | thẻ vuông 8px viền trên 2px mực, **ẩn ảnh** (text-first); story-row ẩn ảnh | **lưới 4 cột** (≤1180: 2 cột, ≤680: 1 cột) thẻ kính gradient bo 18, hover viền tím phát sáng; story-row kẻ đứt |
| Tabs chủ đề | gạch chân đỏ 3px | gạch chân vàng | pill active nền mực, chữ trắng, min-height 44 | mono, gạch chân xanh full-width 2px | "sao băng" gradient tím → vàng phát sáng; `.topicbar-wrap` kính mờ `rgba(7,11,26,.9)` + blur |
| Ticker | nhãn đỏ pill | viền vàng trên/dưới, nhãn pill | nhãn pill | nhãn vuông mono | viền đứt, nhãn pill gradient tím-vàng, bullet `✦` vàng |
| Bài viết | 2 cột nội dung + sidebar phải sticky, serif 19–20px, drop cap đỏ | 1 cột max 820, `.article-side` lưới 2 cột tĩnh bên dưới | 1 cột max 780; thân bài **sans** Plus Jakarta, heading serif; hero bo 18 | 1 cột max 840, thân bài Space Grotesk, drop cap thành chữ màu thường, `.article-side` 2 cột | 1 cột max 760 **căn giữa** (head + meta giữa), thân bài Cormorant ~1.2–1.34rem/1.72, drop cap vàng sao, `.article-side` lưới 2 cột tĩnh bên dưới (≤680: 1 cột) |
| Tóm tắt nhanh | hộp giấy viền trái đỏ 4px, nút pill viền mực | hộp `surface` bo 12 viền trái vàng 3px, nút viền vàng | hộp trắng bo 16 không viền trái, nút pill nền `paper-deep` → accent | hộp vuông viền trái xanh 3px, tiêu đề/nút mono vuông góc | hộp kính gradient bo 20 viền tím mảnh (không viền trái), tiêu đề mono có chấm sao vàng, nút pill viền tím → nền tím chữ tối |

Mọi override layout của theme nằm sau section Responsive của CSS gốc, dùng selector `html[data-theme=…]` (thắng specificity single-class) + `@media` riêng cho ≤1180/≤1080/≤960/≤860/≤680/≥1081 để không vỡ mobile. Riêng `.theme-select` cũng được override nền/viền/mũi tên theo từng theme để đọc rõ trên nền tương ứng (kể cả `option` trong menu xổ).

## 8. Tóm tắt nhanh (`.quick-brief`)

- Vị trí: trong `paintArticle`, giữa `</header>` (`.article-head`) và `<figure class="article-hero">`.
- Markup: `<section class="quick-brief" aria-labelledby="quick-brief-title">` → `.quick-brief-head` (tiêu đề `Tóm tắt nhanh` + `<button id="quick-brief-toggle" aria-expanded="false" aria-controls="quick-brief-panel">` chứa nhãn `.quick-brief-toggle-text` + chevron) → `<div id="quick-brief-panel" hidden>` (`.quick-brief-lead` = dek, `<ul class="quick-brief-list">` tối đa 4 ý, `.quick-brief-note`).
- Nội dung sinh từ `buildQuickBrief(full)`: parse `bodyHtml` bằng DOMParser; câu đầu tiên của mỗi đoạn `<p>` đủ dài (≥50 ký tự, bỏ đoạn trong figure/figcaption/table/aside), dedupe chuẩn hoá với dek và nhau, cắt ~190 ký tự; thiếu thì fallback đoạn đầu.
- Tương tác: click/Enter/Space → đảo `aria-expanded`, `panel.hidden`, class `.is-open`, nhãn "Hiện tóm tắt" ↔ "Ẩn tóm tắt", chevron xoay 180°, `announce()` cho live region. Panel ẩn bằng `[hidden]{display:none!important}`. Luôn mặc định ẩn khi mở bài mới.
- Styling: block CSS base `.quick-brief*` + override theo từng theme (bảng §7).

## 9. Minh họa theo chủ đề bài (cập nhật §4)
- `analyzeSubject` cho điểm scene theo regex từ khóa trên `title + dek + text` (và category làm tie-break): `crypto, health, law, media, chat, money, chip, society, robot, security, model, policy, cloud, generic`.
- SVG giữ khung 1600×900: badge `MINH HỌA TỰ ĐỘNG · <lang> → VI`, tối đa 3 chip (nhãn chủ đề + 2 keyword), wordmark, dòng `TRỌNG TÂM · <nhãn>`; motif vẽ theo scene. Subject lưu vào article JSON + manifest để test/đối chiếu.

## 10. Premium UI refresh layer (nạp từ `ai-thoi-dai-premium/`)
- `www/ai-news-daily/ai-thoi-dai-premium/{index.html,app.js}` giống hệt bản chính; khác biệt nằm ở `styles.css` — một **compatibility layer** thêm ~328 dòng cuối file, không đổi HTML hook/route/JS.
- Đã nạp vào `www/ai-news-daily/styles.css` và giữ nguyên block premium; các tinh chỉnh cần thiết nằm trong section **"Premium layer — integration fixes"** ngay sau đó.
- Thay đổi thị giác chính: container rộng 1320px + gutter `clamp(16px, 3vw, 34px)`; utility bar mảnh 36px; masthead to hơn + border-image gradient; topicbar kính mờ (blur 14px), tab 54px; lead title clamp 2.35–4rem, ảnh 16:9 bo 20 bóng mềm; thẻ tin bo 16 bóng nhẹ + hover nhấc 4px; panel/side-card bo 16; topic feature bo 20; article main max 820, title clamp 2.35–4.6rem, body max 72ch/1.82; quick-brief bo 16; footer + metadata gọn hơn.
- Chuẩn hoá hình học theo theme (giữ identity màu/font/bố cục): magazine card/panel **18px**, terminal card/panel **8px** (bỏ shadow), cosmos card/panel **18px** (giữ nền gradient kính), midnight giữ 14px + viền trắng mờ 10%; cosmos ticker nền `rgba(5,9,24,.92)`.
- Integration fixes (≤680px): utility bar về 2 dòng trái (ngày + cập nhật dòng 1, chip ngôn ngữ dòng 2, cao 50–52px) thay vì 3 dòng căn giữa 69px; **không ẩn** label "Giao diện" mà xếp phía trên select (select 154px tối đa, cao 28px, font 10.5px) để label luôn đọc được ở 375px; tagline dùng hết chiều ngang (broadsheet 8.5px/.1em, cosmos .11em) tránh rớt chữ "TẾ" hoặc tách sao `✦`.
- Kết quả kiểm chứng: 5 theme × 3 viewport không tràn ngang (0px), console errors 0, picker `inTools:true`, `labelVisible:true`, right ≤ 359/745/1246; e2e 7/7 + regression 28/28.

## 11. Kho bài gốc 3 tháng chưa dịch (yêu cầu F)
- **Vị trí:** section `.raw-section` full-width nằm trong `.home-view`, ngay sau `.home-body` (dưới "Mới cập nhật" + sidebar); không đụng `.home-body`/`.home-side`/`.latest-grid` để giữ nguyên hình học theme đã kiểm chứng.
- **Nhận diện:** eyebrow "KHO BÀI GỐC · 3 THÁNG GẦN NHẤT", tiêu đề "Bản tin gốc" + đếm "N bài chưa dịch", đoạn giới thiệu nêu rõ nguyên văn chưa qua dịch máy + ghi chú ngoài bộ lọc chuyên mục; chip lọc ngôn ngữ (`Tất cả`, `EN`, `日本語`, `한국어`, `中文`, `DE`, `ES` — chỉ hiện ngôn ngữ có bài) dạng pill, trạng thái `aria-pressed`; lưới `.raw-grid` 3 cột (≤1080: 2, ≤680: 1); nút "Xem thêm 12 bài" + tiến độ `Đang hiển thị X/N`.
- **Thẻ `.raw-card`:** nền `--surface`, viền `--line-subtle`, bo theo theme (mặc định 16px, magazine 18px, terminal 8px phẳng, cosmos 18px gradient kính, midnight 14px), hover nhấc nhẹ; hàng đầu: badge ngôn ngữ (`lang-badge`) + pill "Chưa dịch" + tên nguồn; tiêu đề + tóm tắt nguyên văn (`lang`, `dir="auto"`, `overflow-wrap:anywhere`, clamp 3 dòng tóm tắt); chân thẻ: chuyên mục màu chủ đề, thời gian tương đối, link "Bài gốc ↗".
- **Trang bài gốc `.raw-article`:** dùng chung `.article-layout`/`.article-head`/`.article-body` nhưng bỏ hero + quick-brief; thêm `.raw-notice` (banner nền accent nhạt, icon địa cầu, tiêu đề "Bài gốc chưa dịch", mô tả, nút "Đọc bài gốc"); `.raw-pill` cạnh topic-pill; tiêu đề/dek/thân bài giữ ngôn ngữ gốc; `.raw-body` dùng `dir="auto"`, giới hạn 72ch; note rỗng `.raw-empty` khi feed không có thân; about-box "Thông tin bài gốc" + sidebar "Bài gốc" ghi rõ trạng thái nguyên bản.
- **Tương thích theme:** mọi màu lấy từ token theme (`--surface`, `--ink`, `--muted`, `--rule`, `--accent`, `--link`) + override riêng cho terminal (bo 8px, không bóng), cosmos (gradient kính, bo 18px), magazine (bo 18px), midnight (bo 14px viền sáng). Không dùng ảnh/minh họa cho bài gốc → không phát sinh request ảnh, không layout shift.

## 12. Dịch dần trong chat (yêu cầu G)
- Không thêm CSS/component mới: bài được promote từ kho gốc trở thành bài dịch thường (`paintArticle`): có hero minh họa chủ đề (`assets/illustrations/<id>.svg`), Tóm tắt nhanh, thân bài giữ heading/quote/ảnh; thẻ trên trang chủ xuất hiện trong lưới bài dịch thay vì thẻ "Chưa dịch" ở kho gốc.
- Kho gốc còn lại vẫn render như cũ; số đếm "N bài chưa dịch" + chip ngôn ngữ đọc từ `manifest.rawArticles`/`raw.languages` nên tự cập nhật khi kho nhỏ dần (752 bài sau batch 001, 6 ngôn ngữ còn đủ).
- **Sửa responsive ảnh lỗi trong thân bài:** `.article-body .img-fallback` bỏ `min-height: 220px` (gây min-width 391px khi có `aspect-ratio: 16/9`, tràn 32px ở 375px với ảnh nguồn bị chặn 403), thay bằng `width: 100%; max-width: 100%; min-width: 0; aspect-ratio: 16/9` — áp cho cả `www/ai-news-daily/styles.css` và bản `ai-thoi-dai-premium/styles.css`. Ảnh fallback mobile giờ cao theo tỷ lệ 16:9 (~193px ở 375px), không tràn ngang.
