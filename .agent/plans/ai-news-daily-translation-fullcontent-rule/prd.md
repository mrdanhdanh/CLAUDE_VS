# PRD mini — Quy tắc đủ nội dung trước khi dịch (ai-news-daily)

- **Mục tiêu:** khi dịch bài gốc sang tiếng Việt, nếu không lấy được đầy đủ nội dung bài gốc (vì bất kỳ lý do gì) thì **không dịch**, chuyển bài sang **danh sách lỗi** để kiểm tra sau.
- **Phạm vi:** `fetch-full.mjs` (mới: lấy đủ nội dung / retry), `apply-translations.mjs` (chặn dịch nếu chưa đủ nội dung, tự fetch trước khi promote), `ingest-raw.mjs` (giữ danh sách lỗi khi get thêm), `app.js` (nhãn `contentSource: page`), test data guarantees, README.
- **Định nghĩa "đủ nội dung":** `extractArticle` (Readability trang gốc hoặc feed đủ dài) trả về thành công và bài gốc được đánh dấu `extraction.fullText = true`.
- **Danh sách lỗi:** `manifest.errorArticles[]` (+ `raw.errorCount`, `stats.errorArticles`), `state.seen[...].status = 'error'`, JSON bài gốc có `fetchError`. Bất biến mới: `rawArticles.length + translatedCount + errorCount === originalCount + addedCount`.
- **Ngoài phạm vi:** không tự động dịch lại, không xóa file JSON bài lỗi; lỗi kiểm tra lại thủ công bằng `fetch-full.mjs --retry-errors` hoặc `--id`.
- **Persistence:** file JSON tĩnh trong `www/ai-news-daily/data/` (manifest/state/articles) · F5 giữ · scope: toàn repo.
