# Plan mini — Quy tắc đủ nội dung trước khi dịch

1. Tạo `full-content.mjs` + `fetch-full.mjs`; thêm script `news:fetch-full` vào `package.json`.
2. Cập nhật `ingest-raw.mjs`: dùng `rawSummaryFromArticle` chung, giữ `errorArticles`/`errorCount`, hỗ trợ `contentSource: 'page'`, reindex bỏ qua bài lỗi.
3. Cập nhật `apply-translations.mjs`: bắt buộc đủ nội dung trước khi promote, tự fetch → fail thì chuyển danh sách lỗi; `--status` hiển thị lỗi; bất biến mới; stats `errorArticles`.
4. Cập nhật `app.js` (nhãn `page`) + `tests/e2e/ai-news-daily.spec.ts` (bất biến + kiểm tra error list).
5. Cập nhật README quy tắc + lệnh; test bằng bản copy tạm (không đụng dữ liệu thật), chạy `node --check`, Playwright data test.

## Verify
- Fixture tạm `.tmp-fulltest` (đã xóa): `fetch-full --id huggingface-67626c11` → lấy đủ 919 từ (contentSource `page`, `extraction.fullText: true`); `--id fake-0001` URL chết → chuyển sang `errorArticles` (attempts 1, JSON `fetchError`, seen `error`); `--retry-errors` → attempts 2; `apply-translations` batch gồm 1 bài đủ nội dung + 1 URL chết → promote 1, bài chết chuyển lỗi, bất biến `chờ + đã dịch + lỗi = 4/4`; `ingest-raw --reindex` giữ nguyên lỗi, không thêm lại bài lỗi vào chờ.
- `node --check` toàn bộ script + app.js OK.
- `npx playwright test tests/e2e/ai-news-daily.spec.ts --reporter=line` → 8/8 pass (58.6s).
- Dữ liệu thật chưa bị thay đổi bởi test: `errorArticles` chưa có (0 lỗi), 940 chờ / 4 đã dịch.
