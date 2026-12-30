# Design mini — Quy tắc đủ nội dung trước khi dịch

- **Module dùng chung:** `scripts/ai-news-daily/full-content.mjs`
  - `rawSummaryFromArticle(article)` (chuyển từ `ingest-raw.mjs` sang để dùng chung)
  - `isFullContent(article)` — `extraction.fullText === true`
  - `loadFullContent(article)` — gọi `extractArticle(..., { allowPageFetch: true })`
  - `applyFullContent(article, res, nowIso)` — cập nhật `bodyHtml`, `wordCount`, `contentSource: 'feed' | 'page'`, `extraction.fullText = true`
  - `describeFullError(error)`, `buildErrorEntry(summary, info, nowIso, prev)`, `refreshRawDerived(manifest, nowIso)`
- **CLI mới:** `scripts/ai-news-daily/fetch-full.mjs`
  - `--id <id,id>` lấy đủ nội dung (bài chờ → enrich; bài lỗi → retry)
  - `--retry-errors` thử lại toàn bộ danh sách lỗi
  - `--status` xem danh sách lỗi; `--dry-run`, `--verbose`, `--help`
  - Thành công: ghi JSON + cập nhật `rawArticles`/`errorArticles` + `state.seen` (`raw`).
  - Thất bại: gỡ khỏi `rawArticles`, thêm vào `errorArticles` với `{stage, code, reason, attempts, firstFailedAt, lastAttemptAt}`, `state.seen.status = 'error'`.
- **apply-translations:** trước khi promote bài gốc, nếu chưa `fullText` thì tự `loadFullContent`; fetch fail → chuyển sang danh sách lỗi, báo `failed`, không ghi bài dịch. Fetch OK mà bản dịch quá ngắn so với bài đầy đủ → fail bình thường (bài vẫn ở danh sách chờ, đã có đủ nội dung).
- **UI:** trang bài gốc nhãn `contentSource === 'page'` → "Thân bài đã tải đầy đủ từ trang gốc".
- **Trạng thái tối giản:** không đổi schema các field cũ; chỉ thêm field mới (errorArticles, fetchError, extraction.fullText, contentSource 'page').
