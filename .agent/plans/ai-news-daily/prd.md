# PRD — AI Thời Đại (AI News Daily)

## 1. Mục tiêu
Tạo một trang tin AI **mới** dạng nhật báo số tại `www/ai-news-daily/`, độc lập với trang tổng hợp cũ `www/ai-news/`:
- Trang chủ: thanh chủ đề, bài nổi bật, danh sách bài mới nhất.
- Click chủ đề: chỉ hiển thị các bài thuộc chủ đề đó (deep-link bằng hash, back/forward hoạt động).
- Bài chi tiết: tiêu đề + dek tiếng Việt, ảnh minh họa tự tạo ở đầu bài, nội dung dịch giữ cấu trúc gốc (heading, đoạn, danh sách, trích dẫn, ảnh, bảng), link bài gốc.

## 2. Nguồn bài
- **28 nguồn free** đã cấu hình và được kiểm chứng chạy thật, đa ngôn ngữ (rút từ 40 nguồn ban đầu sau yêu cầu loại nguồn/bài cần đăng nhập — xem Phase 12 trong `plan.md`):
  - Mỹ/Toàn cầu (EN, 9): TechCrunch AI, WIRED AI*, Google DeepMind, OpenAI News, IEEE Spectrum AI, Microsoft Source AI, MIT News AI, Hugging Face Blog, NVIDIA AI Blog.
  - Châu Âu (EN/DE/ES, 5): Tech.eu, EU Digital Strategy, heise online*, El País Tecnología*, Silicon Republic.
  - Nhật (JA, 4): ITmedia AI+*, AINOW, GIGAZINE, ITmedia NEWS*.
  - Hàn (KO, 6): AI Times, Bloter, ITWorld Korea, CIO Korea, VentureSquare, Yonhap News.
  - Trung (ZH, 4): 36Kr, 量子位 QbitAI, 钛媒体 TMTPost, 爱范儿 ifanr.
  - `*` = nguồn trộn free + trả phí (`mixedAccess: true`): luôn tải trang bài để xác minh quyền đọc free; bài có gate đăng nhập/trả phí bị bỏ qua và ghi `skipped` + `accessWall: true` vào `state.seen` (không đăng lại, không để lại file).
  - Đã loại hẳn khỏi registry 12 nguồn chỉ có bài trả phí/đăng nhập: Le Monde, Nikkei xTECH, Toyo Keizai, Il Sole 24 Ore, Numerama, The Decoder, The Verge, MIT Technology Review, Corriere, Sifted, Ars Technica, AI Era.
- Nguồn chuyên AI: nhận toàn bộ bài. Nguồn công nghệ tổng hợp: lọc theo từ khóa AI đa ngôn ngữ.
- Mỗi lần chạy chọn bài theo hạn mức (mặc định 8, `--max`), ưu tiên mới + đa dạng vùng/nguồn (tối đa 2 bài/nguồn/lượt).
- Gate detection (`scripts/ai-news-daily/access.mjs`): meta `content_tier`, JSON-LD `isAccessibleForFree`/`hasPart`/`isPremiumArticle`, DOM gate markers, teaser cuối feed/trang, text gate (đăng nhập/hội viên/đăng ký), so độ dài với `wordCount` khai báo, cắt chrome cuối bài (`stripTailChrome`).

## 3. Dịch thuật
- Dịch toàn bộ tiêu đề, excerpt và từng block nội dung sang tiếng Việt.
- Provider:
  1. LLM OpenAI-compatible nếu có `AI_NEWS_LLM_API_KEY` / `OPENAI_API_KEY` (chất lượng cao nhất).
  2. Fallback mặc định: Google Translate endpoint miễn phí (không cần key), dịch theo block, giữ inline HTML.
- Giữ inline link/strong/em; dịch sát nghĩa, giữ tên riêng; ghi rõ engine + disclaimer "bản dịch tự động, đối chiếu bản gốc".

## 4. Hình ảnh minh họa
- Tự tạo SVG editorial 1600×900 cho từng bài trong pipeline (deterministic theo id + tiêu đề + chủ đề), lưu local `assets/illustrations/<id>.svg`.
- **Minh họa phải phù hợp nội dung chính của bài** (yêu cầu C): `analyzeSubject({title, dek, text, category})` chọn scene theo từ khóa trong tiêu đề/sapo/toàn văn (`crypto, health, law, media, chat, money, chip, society, robot, security, model, policy, cloud, generic…`), không chỉ theo chuyên mục. SVG gồm scene tương ứng + nhãn chủ đề + 2 keyword chip + dòng `TRỌNG TÂM · <chủ đề>`; subject (`scene, label, keywords`) lưu trong article JSON + manifest summary.
- `--refresh-illustrations` vẽ lại SVG cho toàn bộ bài đã đăng theo nội dung từng bài (không quét feed, không đổi edition/lastScanAt).
- Dùng làm ảnh đầu bài (16:9) và thumbnail (object-fit cover); caption ghi rõ chủ đề minh họa.
- Ảnh gốc trong bài (nếu có) được tải về local `assets/originals/<id>/` để giữ bố cục và tránh hotlink.

## 5. Quy trình thủ công + state chống trùng
- CLI: `node scripts/ai-news-daily/pipeline.mjs` (tuỳ chọn `--max`, `--dry-run`, `--source <id>`, `--max-age-days`, `--force`, `--verbose`).
- GitHub Actions: `.github/workflows/ai-news-daily.yml` chỉ `workflow_dispatch` (kích hoạt thủ công trên GitHub UI hoặc `gh workflow run`), commit dữ liệu + ảnh, không tự deploy (Pages workflow lo).
- State công khai: `www/ai-news-daily/data/state.json`:
  - `lastScanAt`: thời điểm quét thành công gần nhất (hiển thị trên trang).
  - `seen`: map theo URL canonical + titleKey; bài đã xuất bản hoặc đã bỏ qua sẽ không được xử lý lại.
  - `runs`: lịch sử các lần chạy.
- Chống trùng 2 lớp: `lastScanAt` (lookback overlap 24h để không sót bài đăng muộn) + `seen` URL/title. Bài cũ hơn `maxAgeDays` (mặc định 21 ngày) bị bỏ qua.

## 6. Persistence
- Dữ liệu bài viết — Persistence: file tĩnh trong repo `www/ai-news-daily/data/*.json` + `assets/**` (ghi bởi pipeline, commit bởi workflow) · F5: giữ nguyên · Scope: global (mọi người xem cùng snapshot).
- Giao diện đã chọn — Persistence: `localStorage['ai-news-daily:theme']` (script inline trong `<head>` apply trước khi vẽ, không nháy màu) · F5: giữ · Scope: per-browser (mỗi trình duyệt tự chọn; mặc định `broadsheet`). Nút ẩn/hiện Tóm tắt nhanh luôn mặc định ẩn sau mỗi lần mở bài (không lưu trạng thái).
- Không có backend/DB; trang là static site trên GitHub Pages.

## 6b. Giao diện & Tóm tắt nhanh (yêu cầu B + C)
- **Combobox chọn giao diện** `#theme-select` (label "Giao diện") đặt ở **cuối thanh chuyên mục sticky** (`.topicbar-tools`, có vạch ngăn dọc) — tách hẳn khỏi utility bar (chỉ còn ngày — cập nhật — chip ngôn ngữ). 5 lựa chọn: `broadsheet` (Nhật báo · Báo giấy — mặc định), `midnight` (Đèn đêm · Tối), `magazine` (Tạp chí · Hiện đại), `terminal` (Kỹ thuật · Tối giản), `cosmos` (Huyền bí · Vũ trụ — nền sao tinh vân `#070b1a`, Cormorant Garamond + Manrope, lead căn giữa, thẻ "Nổi bật khác" chỉ chữ 3 cột, lưới 4 thẻ kính). Mỗi giao diện khác biệt thật về **cách sắp xếp/bố cục, màu sắc, phông chữ** (không chỉ đổi màu): xem `design.md` §7. Đổi theme áp dụng ngay cho mọi view (home/topic/article/state/footer), đổi `meta[name=theme-color]`, thông báo qua live region; font bổ sung của theme chỉ được tải khi theme đó được dùng (`#theme-fonts`). Picker + label hiển thị đủ và nằm trong viewport ở 375/768/1280 với mọi theme (≤680px: label nhỏ phía trên select, tab chuyên mục cuộn ngang bên trái).
- **Tóm tắt nhanh trong bài viết** (`.quick-brief`, giữa header bài và ảnh hero): mặc định **ẩn**; nút `#quick-brief-toggle` (`aria-expanded`, `aria-controls="quick-brief-panel"`) hiện/ẩn bằng chuột hoặc bàn phím (Enter/Space), nhãn đổi "Hiện tóm tắt" ↔ "Ẩn tóm tắt", mũi tên xoay, thông báo live region. Nội dung gồm câu dẫn (dek) + tối đa 4 ý chính trích từ nội dung bài dịch (câu đầu các đoạn đủ dài, lọc trùng với dek và nhau) + ghi chú nguồn trích.

## 6c. Kho bài gốc 3 tháng chưa dịch (yêu cầu F)
- **Mục tiêu:** lưu toàn bộ bài AI đủ điều kiện trong 90 ngày gần nhất từ 28 nguồn ở dạng **nguyên bản, chưa dịch** (không qua Google Translate), hiển thị trên trang chủ và cho phép đọc nguyên văn từng bài; sau đó nghiên cứu công cụ dịch chính xác hơn.
- **Dữ liệu:** `manifest.rawArticles[]` + `manifest.raw` (metadata: `windowDays: 90`, `cutoff`, `count`, `languages`, `regions`, `sources`, `withBody`, `summaryOnly`, `backfilledAt`); mỗi bài lưu `data/articles/<id>.json` với `untranslated: true`, `translation.status: 'pending'`, `bodyHtml` đã sanitize từ feed (hoặc tóm tắt nếu feed chỉ có summary), **không có minh họa SVG** (không phải bài dịch). `state.seen` ghi status `'raw'`; edition của ấn phẩm dịch không đổi.
- **Trang chủ:** section "Bản tin gốc · 3 tháng gần nhất" (dưới phần tin dịch) với số lượng, chip lọc ngôn ngữ, lưới thẻ nguyên văn (badge ngôn ngữ + "Chưa dịch", tiêu đề/tóm tắt giữ ngôn ngữ gốc, nguồn, thời gian, chuyên mục, link bài gốc) và nút "Xem thêm" (12 thẻ/lần) — không dựng toàn bộ ~756 thẻ vào DOM.
- **Trang bài gốc:** banner "Bài gốc chưa dịch" + nút "Đọc bài gốc"; không hiển thị "Tóm tắt nhanh" hay hero minh họa; thân bài `lang`/`dir="auto"` theo ngôn ngữ nguồn; about-box "Thông tin bài gốc" ghi trạng thái Chưa dịch.
- **Persistence:** file tĩnh trong repo `www/ai-news-daily/data/**` (ghi bởi `npm run news:raw`, commit thủ công/workflow) · F5: giữ · Scope: global. Bộ lọc ngôn ngữ + trang đang xem chỉ ở bộ nhớ (reset khi tải lại).

## 7. Non-goals
- Không thay thế/xoá trang `www/ai-news/` cũ.
- Không đăng ký tài khoản, không bình luận, không realtime streaming.
- Không cào dữ liệu sau paywall; bài/nguồn cần đăng nhập hoặc trả phí bị loại khỏi registry hoặc bị bỏ qua ở cấp bài (ghi state `skipped`).
- Không upload file do người dùng tạo; không phải công cụ chỉnh sửa giao diện tuỳ ý (chỉ 5 preset).

## 8. Acceptance
- Trang chạy với `npx serve www`, có ≥ 8 bài thật đã dịch từ ≥ 5 vùng; **28 nguồn** cấu hình, không còn nguồn/bài cần đăng nhập/trả phí.
- Click từng chủ đề lọc đúng; reload/deep-link đúng; back/forward đúng.
- Mỗi bài có ảnh minh họa đầu bài + thumbnail **phù hợp nội dung chính** (scene + nhãn + keyword chip theo bài); nội dung giữ heading/list/quote/ảnh gốc; link nguồn gốc hoạt động.
- Chạy pipeline lần 2 không tạo bài trùng; `lastScanAt` cập nhật; edition tăng khi có bài mới; state ghi nhận đủ (`published`/`skipped`/`removed`, có `accessWall` cho bài paywall).
- Ảnh minh họa + giao diện đạt kiểm tra 375/768/1280, không tràn ngang (≤ 2px) cho cả 5 giao diện, a11y keyboard, prefers-reduced-motion, loading/empty/error states.
- Combobox đổi giao diện: ≥ 3 giao diện mới khác biệt về sắp xếp + màu + font; lưu lựa chọn, F5 giữ nguyên; font mới chỉ tải khi dùng.
- Bài viết có nút ẩn/hiện Tóm tắt nhanh; mặc định ẩn; `aria-expanded`/`aria-controls` đúng; dùng được bằng bàn phím; hiển thị đẹp trên cả 5 giao diện.
- **Dịch dần trong chat (yêu cầu G):** mỗi lô dịch tay trong chat được áp bằng `apply-translations.mjs`; bài promote giữ `id`, có minh họa + `translation.mode: 'chat'`/`engine`/`batch`, rời kho gốc sang bài dịch; mốc gốc bất biến `raw.originalCount = 756`, `rawArticles.length + raw.translatedCount = 756`, `totalItems = 769`; 13 bài legacy không bị ghi đè; `state.seen` chuyển `raw` → `published`.
