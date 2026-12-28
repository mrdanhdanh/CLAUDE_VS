# Nghiên cứu công cụ dịch chính xác hơn Google Translate — AI Thời Đại

Ngày: 28/12/2026 · Trạng thái: **nghiên cứu, chưa tích hợp** · Phạm vi: dịch tin AI từ 6 ngôn ngữ nguồn (en, ko, ja, zh, de, es) sang tiếng Việt cho `www/ai-news-daily/`.

## 1. Hiện trạng pipeline dịch

`scripts/ai-news-daily/translate.mjs`:

- **Mặc định (không có API key):** Google Translate endpoint miễn phí `translate_a/single` — gửi **từng khối HTML rời rạc** (mỗi khối 1 request, không có ngữ cảnh câu trước/câu sau, không có tiêu đề bài, không có glossary), khối > 4.200 ký tự bị tách thành plain text 1.400 ký tự (mất thẻ inline), giới hạn 4 request đồng thời.
- **Nhánh LLM (đã có nhưng chưa dùng vì chưa cấu hình key):** API OpenAI-compatible (`AI_NEWS_LLM_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`), mặc định `gpt-4o-mini` hoặc `gemini-2.0-flash`, temperature 0.2, gom tối đa 6 khối / 6.500 ký tự mỗi batch, **không có glossary, không truyền ngữ cảnh bài, tiêu đề dịch riêng lẻ, không có bước QA/repair**, lỗi thì fallback Google.
- Kết quả hiện tại: 13 bài dịch + 756 bài gốc chưa dịch (kho 90 ngày, `translation.status = 'pending'`, `engine = null`).
- Tổng dung lượng thân bài kho gốc (bỏ thẻ HTML): **1.340.455 ký tự** — en 817.551 · ko 247.111 · zh 143.119 · ja 127.139 · es 3.446 · de 2.089 (de/es gần như chỉ có tiêu đề/tóm tắt).

## 2. Bằng chứng chất lượng 2025–2026 (nguồn độc lập & vendor)

| Nguồn | Phạm vi | Kết luận chính |
|---|---|---|
| **WMT26** (Kocmi et al., 10/2026) | 46 hệ thống, 23 cặp ngôn ngữ, chấm lỗi bởi người | Gemini 3.1 Pro là LLM đơn mạnh nhất (top cluster 15/23 cặp); hệ thống tốt nhất Wayfinder (ghép Gemini 3.1 Pro + GPT-5.5 + mô hình khác). Google Translate bị đưa vào làm mốc so sánh: xếp 16–19/… vào tiếng Đức, 18–21 vào tiếng Séc; EN→DE: Gemini 3.1 Pro 78.2, GPT-5.5 77.1, Google Translate 57.1. Không hệ thống nào thắng mọi cặp. |
| **Intento — State of Translation Automation 2026** (15/10/2026) | 57 mô hình, 80 ngôn ngữ, 4 văn bản nghiệp vụ ~3.000 từ, 10 yêu cầu theo MQM | LLM ít lỗi hơn MT engine tốt nhất ở **cả 80 ngôn ngữ**. Tiếng Việt (EN→VI): Claude Opus 4.8 **13,8 lỗi có trọng số/1.000 từ** (đạt mọi yêu cầu Standard: văn phong, thẻ HTML, định dạng), Claude Fable 5 13,8; Gemini 3.5 Flash và 3.1 Pro 22,1 (trượt tiêu chí chất lượng chung); DeepL Next Gen 23,4 (đứng đầu COMET-Kiwi nhưng trượt chất lượng chung, văn phong, thẻ HTML); Google Translation LLM **69,9**; Microsoft Translator 67,9 (bảng toàn cầu). Open-weight tốt nhất: Google Gemma 4 35,3. |
| Intento — chi phí/năng lực tiếng Việt | USD / triệu ký tự (1 bước) | Gemini 3.5 Flash $3,25 · Gemini 3.1 Pro $4,37 · Claude Sonnet 5 $6,68 · **Claude Opus 4.8 $16,82** (rẻ nhất đạt mọi yêu cầu Standard) · Google Translation LLM $21,37 · DeepL Next Gen $27,50 · Claude Fable 5 $33,56. |
| Intento — nhiều bước & thẻ HTML | Cùng bộ test | LLM 1 bước chỉ đạt chất lượng chung ở 21% trường hợp; sửa 2 bước nâng 24% trường hợp còn thiếu, 3 bước nâng 60%; median lỗi 36 → 28 → 16 lỗi/1.000 từ. Ở 28 ngôn ngữ (có **tiếng Nhật, Hàn**) mọi giải pháp 1 bước đều trượt Basic. Lỗi thẻ HTML: 98% bản dịch MT engine vs 41% LLM; sửa thẻ tự động cứu 90% ca chỉ lỗi thẻ. Gemini 3.1 Pro giữ đủ thẻ ở 72/75 ngôn ngữ; Claude Opus 4.8 11/45; DeepL Next Gen (off-the-shelf) mất thẻ ở mọi ngôn ngữ. |
| **Alconost** (05/2026) | 5.632 đánh giá, 97 dự án, 20 ngành | AQI 2025–26: Gemini 77,7 · Claude 75,6 · GPT 73,1 · Mistral 71,9 · DeepSeek 71,5 · DeepL 70,8 · Amazon 69,9 · ModernMT 69,1 · Microsoft 67,9. DeepSeek mạnh nhất tiếng Trung giản thể; DeepL mạnh nhất tiếng Bồ Đào Nha (EU); Claude nhỉnh ở tiếng Đức. |
| **Quantslant** (07/10/2026) | 70 câu EN/PL có bẫy (thành ngữ, jargon IT, pháp lý, y tế, kính ngữ), 2 giám khảo LLM | GPT-6.1 Sol 9,75 · Gemini 3.8 Flash 9,41 · DeepSeek V4 Pro 9,25 · Claude Sonnet 5.5 9,16 · Mistral Large 4 9,08 · DeepL web 8,84 · Google Translate **6,25** (56,5 lỗi/70 câu, sai nghĩa 29 lần). Mẫu nhỏ, không thay thế benchmark người. |
| **Localazy** (06/2026) | Đánh giá đa mô hình có/không ngữ cảnh | "Context beats model choice" — ngữ cảnh (đoạn trước/sau, glossary, style guide, TM) quan trọng hơn chọn model; Claude dẫn đầu về coherence/style/context. |
| **Framer** (03/2026) | Test cấu trúc HTML + glossary | Cùng một model, mức "reasoning" thấp làm rơi glossary (GPT 5.2 67%, Gemini 3 Flash 83%) còn mức medium đạt 100%; HTML 100% ở các model được thử. Cần kiểm tra cấu trúc tự động, không tin model. |
| **DeepL** (docs + blog) | Sản phẩm | Hỗ trợ tiếng Việt từ 06/2025 (next-gen models), glossary có tiếng Việt; API có `tag_handling=html` / `model_type=quality_optimized`. Nhưng tiếng Việt vẫn xếp sau LLM (Intento 23,4 vs 13,8 lỗi/1.000 từ) và giá đắt nhất trong nhóm ($27,50/M ký tự). Bản API Free 500k ký tự/tháng; gói Developer 1.000.000 ký tự dùng thử. |

**Nguồn:** inten.to/state-of-translation-automation (+ `/languages/english-to-vietnamese-translation.html`, `/models/`), oplon.org/blog/best-ai-translator (tóm tắt WMT26), lingohub.com/blog/best-llm-for-translation-a-comparison-of-leading-models, alconost.com/en/blog/best-llm-for-translation-2026, localazy.com/blog/the-great-llm-translation-war-pt-2-2026, quantslant.com/best-ai-translator-deepl-vs-llms, framer.com/blog/how-we-pick-translation-models-for-framer, developers.deepl.com (languages, glossaries, model types), support.deepl.com (API plans).

## 3. Mô hình chuyên dịch mã nguồn mở / giá rẻ (đáng cân nhắc)

| Công cụ | Điểm mạnh | Lưu ý |
|---|---|---|
| **Qwen-MT** (Alibaba, qwen-mt-plus/flash/lite) | 92 ngôn ngữ (có vi, zh, ja, ko, de, es); **term intervention (glossary), domain prompt, translation memory** ngay trong request; flash rất nhanh/rẻ, có streaming; WMT26 có biến thể Qwen-MT-Lumen (14B) đạt chất lượng tương đương hệ proprietary En→Vi. | Chất lượng tiếng Việt chưa có số độc lập ngang Intento; nên test trên bài mẫu. Là lựa chọn tốt cho zh/ja/ko và dịch khối lượng lớn. |
| **Tencent Hy-MT3 / Hunyuan-MT** | WMT25 nhất 30/31 cặp; Hy-MT3 (2026) có 1.8B / 7B / 30B-A3B, 102 ngôn ngữ gồm tiếng Việt; bản 1.8B vượt vài API thương mại theo TransRubric của nhóm tác giả; có fine-tune cộng đồng EN↔VI chạy GGUF/llama.cpp, có thể chạy nội bộ hoặc GitHub Actions. | Giấy phép: Hunyuan-MT-7B dùng Tencent Hunyuan Community License (loại EU/UK/Hàn Quốc); Hy-MT3-1.8B được công bố Apache 2.0 (kiểm tra lại trước khi dùng thương mại). Chất lượng tiếng Việt cần tự đánh giá. |
| **Google Gemma 4** (open-weight) | Best open-weight cho tiếng Việt theo Intento (35,3 lỗi/1.000 từ, $0,13/M ký tự) | Vẫn ~2,6× lỗi so với Claude Opus 4.8; cần GPU. |

## 4. So sánh nhanh cho nhu cầu của AI Thời Đại

Tiêu chí: tiếng Việt báo chí chính xác · giữ cấu trúc HTML (đang dịch theo khối) · thuật ngữ AI nhất quán · xử lý 6 ngôn ngữ nguồn (chủ yếu en/ko/ja/zh) · chi phí · vận hành tĩnh/GitHub Actions (không server).

| Giải pháp | Chất lượng tiếng Việt | Giữ HTML | Glossary/ngữ cảnh | Chi phí dịch toàn bộ 756 bài gốc* | 8 bài/ngày (~4k ký tự/bài) |
|---|---|---|---|---|---|
| **Claude Opus 4.8-class (1 bước + QA)** | Cao nhất (13,8 lỗi/1.000 từ; đạt mọi Standard Intento) | Tốt (prompt + kiểm tra tự động) | Glossary trong prompt, ngữ cảnh bài, 2–3 bước | ~$22,55 | ~$16,15/tháng |
| **Gemini 3.1 Pro / 3.5 Flash** | Gần cao (22,1 lỗi/1.000 từ; WMT26 top; giữ thẻ 96%/72/75 ngôn ngữ) | Rất tốt (prompt) | Glossary, ngữ cảnh, domain prompt | ~$5,86 (Pro) / ~$4,36 (Flash) | ~$4,20 / ~$3,12 |
| **Qwen-MT-Plus/Flash** | Chưa có số độc lập cho vi; mạnh ở zh/ja/ko | Cần kiểm tra (JSON/khối) | Có sẵn term intervention + TM | Rẻ, theo bảng giá Alibaba | Rất thấp |
| **DeepL Next Gen API** | Khá (23,4 lỗi/1.000 từ; mạnh de/es) | Kém nếu không bật tag_handling; lose tags theo Intento | Có glossary, nhưng không ngữ cảnh bài | ~$36,86 | ~$26,40 |
| **Google Translation LLM** (không phải endpoint free) | Kém nhất (69,9 lỗi/1.000 từ) | Kém | Có glossary | ~$28,65 | ~$20,52 |
| **Microsoft Translator** | Kém (67,9 lỗi toàn cầu; TransRubric 71,1) | Có textType=html | Có glossary | — | — |
| **Google Translate endpoint free (hiện tại)** | Kém nhất, không ngữ cảnh/glossary | Tách plain text khi khối dài | Không | $0 | $0 |
| **Open-weight tự host (Hy-MT3/Qwen-MT/Gemma 4)** | Trung bình–khá, cần tự test | Phải tự dựng harness | Có thể tự làm | $0 phí API, tốn GPU/thời gian | — |

*Tính theo tổng 1.340.455 ký tự thân bài kho gốc × đơn giá Intento 2026 cho tiếng Việt (1 bước, chưa gồm bước QA/repair). Thực tế rẻ hơn nếu chỉ dịch tiêu đề/tóm tắt các bài `none`/`summary`, hoặc dịch tiêu đề trước.

**Nhận định:**

1. **Google Translate không còn là lựa chọn tốt cho bản tin tiếng Việt**: WMT26 xếp gần cuối, Quantslant 6,25/10, Intento cho thấy LLM đỉnh ít lỗi hơn khoảng 40% so với MT engine tốt nhất ở tiếng Việt.
2. **LLM có ngữ cảnh là hướng đúng, nhưng "model thôi chưa đủ"** — Intento chỉ ra khác biệt giữa harness (prompt + glossary + pre/post-processing) là 2,4×; Localazy: ngữ cảnh đánh bại chọn model. Pipeline hiện tại đang dịch **rời từng khối, không ngữ cảnh, không glossary**, và chưa dùng LLM vì thiếu key.
3. **Không nên dùng một engine cho mọi việc**: xu hướng WMT26 là hệ thống lai (Wayfinder); chiến lược tốt nhất cho trang là **draft bằng model giữ cấu trúc tốt (Gemini 3.x Pro/Flash hoặc Qwen-MT cho zh/ja/ko) → QA/repair bằng model tiếng Việt tốt nhất (Claude Opus-class) → kiểm tra tự động → người duyệt tiêu đề/sapo**. Với chi phí hiện tại (8 bài/ngày × 4k ký tự), kể cả phương án Claude Opus-class + QA vẫn chỉ ~$15–25/tháng.
4. **Dịch toàn bộ 756 bài gốc không cần thiết ngay**: chi phí thấp (~$6–23 cho toàn bộ kho nếu cần), nhưng nên ưu tiên tiêu đề + tóm tắt và bài mới; giữ `translation.status = 'pending'` cho đến khi chọn engine, rồi dịch theo lô và đánh dấu `published` dần.

## 5. Đề xuất kiến trúc dịch (chưa tích hợp)

### 5.1. Engine theo tầng

- **Tầng lựa chọn A (khuyến nghị mặc định): Gemini 3.1 Pro / 3.5 Flash** (hoặc model OpenAI-compatible tương đương thế hệ mới) qua nhánh `LlmTranslator` đã có — vì giữ thẻ HTML tốt nhất trong benchmark, tiếng Việt khá (22,1 lỗi/1.000 từ), giá thấp ($3–4/M ký tự).
- **Tầng lựa chọn B (bài dẫn / bài nổi bật + bước QA): Claude Opus-class** — tiếng Việt tốt nhất (13,8 lỗi/1.000 từ, đạt mọi yêu cầu Standard Intento), kể cả chi phí vẫn rất thấp cho quy mô 8 bài/ngày.
- **Tầng lựa chọn C (thử nghiệm cho khối Trung/Nhật/Hàn hoặc batch lớn): Qwen-MT-Plus/Flash** (term intervention + translation memory) hoặc **Hy-MT3 tự host** (Apache 2.0 — cần xác nhận license), so sánh blind với A/B trên bộ vàng.
- **Không chọn làm engine chính:** DeepL Next Gen cho tiếng Việt (đắt, kém hơn LLM 40%, xử lý thẻ kém trừ khi bật tag_handling), Google Translation LLM, Microsoft Translator. DeepL chỉ có thể dùng cho cặp de→vi/es→vi nếu cần.
- **Bỏ hẳn** endpoint Google Translate miễn phí khỏi đường publish (giữ làm fallback "không bao giờ publish tự động" hoặc bỏ luôn).

### 5.2. Harness dịch (phần quan trọng hơn chọn model)

1. **Ngữ cảnh bài:** gửi kèm tiêu đề gốc, sapo (dek), chuyên mục, 1 đoạn trước/sau và yêu cầu giọng văn (báo chí trung tính, xưng "AI Thời Đại", không dùng "quý vị" kiểu hành chính). Dịch **tiêu đề + sapo + đoạn đầu trong cùng một request**; với bài ≤ ~8–12k token, dịch toàn bộ trong 1 request (hoặc vài batch liên tiếp có "running context" của bản dịch trước).
2. **Glossary tiếng Việt + style guide** (`scripts/ai-news-daily/glossary-vi.tsv`): ~30–50 thuật ngữ AI cốt lõi (ví dụ: model → mô hình, agent → tác tử/đại lý AI [chốt 1 cách], inference → suy luận, open-weight → trọng số mở, benchmark → điểm chuẩn, training → huấn luyện, regulation → quy định…), quy tắc giữ nguyên tên sản phẩm/công ty/người, giữ số/ngày/đơn vị, đổi định dạng số/ngày theo tiếng Việt, giữ link trong `<a>`. Chỉ chèn các thuật ngữ **có mặt trong đoạn** (RAG-lite) thay vì nhồi cả bảng — đúng cách Intento làm (42/57 model nhận glossary qua prompt).
3. **Translation memory (TM):** lưu tiêu đề/bản dịch đã duyệt để tái sử dụng và giữ nhất quán tên bài, tên sản phẩm; 1–3 ví dụ mẫu cùng chuyên mục trong prompt (WMT 2025 y khoa: ví dụ mẫu hiệu quả hơn danh sách thuật ngữ).
4. **Giữ cấu trúc:** giữ cách tách khối hiện có (chỉ dịch block lá, giữ thẻ inline), nhưng **không tách plain text làm mất thẻ** — thay bằng chia batch theo ngân sách token và yêu cầu giữ nguyên placeholder `{{1}}`…; sau khi dịch chạy kiểm tra tự động: số thẻ mở/đóng, `href` không đổi, số/URL/`<code>` không đổi, độ dài tỷ lệ, ký tự Unicode, không thêm entity lạ (theo bộ 6 yêu cầu định dạng của Intento). Lỗi → retry kèm thông báo lỗi cụ thể; vẫn lỗi → giữ nguyên block gốc (hiện đã có) nhưng không publish nếu quá ngưỡng.
5. **Bước QA/repair (2–3 bước):** pass 2 dùng model mạnh (Claude Opus-class) chỉ để **sửa lỗi** theo rubric MQM (sai nghĩa, thiếu ý, thuật ngữ, văn phong, thẻ) chứ không dịch lại từ đầu; pass 3 chỉ chạy khi pass 2 còn lỗi. Dữ liệu Intento: 2 bước giảm median 36 → 28, 3 bước → 16 lỗi/1.000 từ; sửa thẻ cứu 90% ca chỉ lỗi thẻ. Với 8 bài/ngày chi phí QA thêm không đáng kể.
6. **Đo chất lượng thường xuyên:** bộ vàng 20–30 đoạn/bài đại diện 6 ngôn ngữ (en/ko/ja/zh/de/es) + tiêu đề; chấm tự động COMET-Kiwi (hoặc MetricX) + rubric LLM judge có mẫu người duyệt; theo dõi lỗi/1.000 từ, lỗi thẻ, lỗi glossary. Không dựa vào BLEU đơn thuần. Mỗi lần đổi model/prompt phải chạy lại bộ vàng.
7. **Người duyệt:** tiêu đề + sapo + 3 đoạn đầu là phần độc giả thấy nhiều nhất → duyệt tay hoặc ít nhất gắn cờ các tiêu đề bị model sửa quá nhiều; giữ `translation.engine` + model + ngày + pass trong JSON để truy vết.
8. **Chính sách "chưa dịch":** giữ nguyên kho bài gốc `pending` và cơ chế `rawArticles`; khi engine mới chạy, dịch theo lô (ưu tiên bài mới + bài có thân feed), đánh dấu `status: translated` + `engine` + `qaPasses`, và chỉ publish bài đạt kiểm tra tự động.

### 5.3. Việc cần làm trong repo (khi được duyệt triển khai)

| File | Thay đổi đề xuất |
|---|---|
| `scripts/ai-news-daily/translate.mjs` | Thêm `glossary-vi.tsv` + loader; context builder (title/dek/prev paragraph/category); provider chain (`AI_NEWS_TRANSLATE_PROVIDER=llm|google|auto`), cấu hình model riêng cho draft/QA (`AI_NEWS_LLM_MODEL_DRAFT`, `AI_NEWS_QA_MODEL`); bỏ fallback Google cho publish; placeholder + kiểm tra cấu trúc; thêm `qaPass()` |
| `scripts/ai-news-daily/glossary-vi.tsv` (mới) | Thuật ngữ AI + tên riêng + quy tắc định dạng |
| `scripts/ai-news-daily/eval-translation.mjs` (mới) | Bộ vàng + COMET/rubric, báo cáo lỗi/1.000 từ, lỗi thẻ, glossary |
| `scripts/ai-news-daily/ingest-raw.mjs` + `pipeline.mjs` | Lệnh `--translate-pending` dịch dần kho gốc theo lô (tái dùng `translateArticleHtml`), cập nhật `translation.status`/`engine`/`qaPasses` |
| `.github/workflows/ai-news-daily.yml` | Secrets `AI_NEWS_LLM_API_KEY`, `AI_NEWS_LLM_BASE_URL`; bước eval cho PR đổi prompt/model |
| `www/ai-news-daily/` | Hiển thị badge engine thật (`translation.engine`) và số pass QA; thêm nút "Dịch bài này" không bắt buộc (nếu sau này có backend) — chưa làm |

## 6. Ước tính chi phí thực tế (theo Intento 2026, USD/triệu ký tự)

- Dịch toàn bộ 756 bài gốc (1,34M ký tự): Claude Opus 4.8-class ~$22,55 · Gemini 3.1 Pro ~$5,86 · Gemini 3.5 Flash ~$4,36 · DeepL Next Gen ~$36,86 · Google Translation LLM ~$28,65. Cộng thêm 30–50% nếu có 1–2 pass QA bằng model mạnh.
- Vận hành ổn định 8 bài mới/ngày (~4.000 ký tự/bài ≈ 0,96M ký tự/tháng): Claude Opus-class ~$16/tháng · Gemini 3.1 Pro ~$4,20/tháng · Gemini 3.5 Flash ~$3,12/tháng. Không đáng kể so với chi phí vận hành repo.
- Thử nghiệm ban đầu: tạo bộ vàng ~20 đoạn × 6 ngôn ngữ + 10 tiêu đề, chạy 2–3 model rồi so sánh blind.

## 7. Kết luận

- **Không có công cụ nào vừa chính xác nhất ở mọi ngôn ngữ vừa rẻ nhất** — WMT26, Intento và Alconost đều cho thấy thứ hạng thay đổi theo cặp ngôn ngữ và theo harness.
- Với tiếng Việt, **LLM (Claude Opus-class, Gemini 3.x Pro/Flash, GPT-5.5-class) vượt DeepL/Google/Microsoft rõ rệt**; DeepL chỉ còn là lựa chọn cho cặp châu Âu (de→vi/es→vi).
- Ưu tiên cải thiện harness trước (ngữ cảnh bài + glossary + kiểm tra cấu trúc + QA/repair + bộ vàng) rồi mới chọn model giữa nhóm dẫn đầu; cấu hình đề xuất: **Gemini 3.x Pro/Flash draft + Claude Opus-class QA/repair**, fallback/khối zh-ja-ko thử nghiệm **Qwen-MT** hoặc **Hy-MT3**.
- Chi phí cho quy mô hiện tại là rất nhỏ (~$3–25/tháng), nên tiêu chí chất lượng nên được ưu tiên hơn tiết kiệm.
- Chưa có thay đổi mã nguồn nào cho dịch thuật được thực hiện trong đợt này; kho bài gốc 756 bài đã sẵn sàng (`pending`) để dịch lại khi chọn engine. *(Cập nhật 28/12/2026: xem §9 — người dùng chọn dịch dần trong chat; đã thêm `apply-translations.mjs` để áp bản dịch chat, `translate.mjs` vẫn không đổi.)*

## 8. Phương án miễn phí (cập nhật 28/12/2026)

| Phương án | Miễn phí gì | Dùng được trong pipeline tự động? | Chất lượng tiếng Việt | Ghi chú |
|---|---|---|---|---|
| **Gemini API free tier** (Google AI Studio) | Input & output miễn phí cho dòng Flash (vd. Gemini 3.8 Flash, 3.6 Flash, 3.1 Flash-Lite, 3 Flash Preview); rate limit xem trong AI Studio | **Có** — chỉ cần `GEMINI_API_KEY` + `AI_NEWS_LLM_MODEL`; nhánh `LlmTranslator` đã có sẵn (nhớ đổi model mặc định `gemini-2.0-flash` sang dòng 3.x Flash) | Khá–tốt: Intento 2026 đo Gemini 3.5 Flash / 3.1 Pro = 22,1 lỗi/1.000 từ EN→VI (Claude 13,8; DeepL 23,4; Google Translation LLM 69,9) | Free tier: Google được dùng nội dung để cải thiện sản phẩm → chỉ dùng với tin RSS công khai. **Khuyến nghị làm phương án miễn phí chính.** |
| **OpenCode free models** (OpenCode Console, 28/12/2026: 11 model) | 11 model $0 (DeepSeek V4.1 Flash 1214 Free, Hy4.1 flash Free, MiMo-V2.6-Flash Free, Muse Ember 1.1 Free, Flint 1.1 Free, Iceman Free, Big Pickle, Tidepool Alpha Free, Nemotron 3.5 Lightning/Super VL Free, Jev 1.13 Free) | **Không** — docs OpenCode: *"Free-tier chat models require OpenCode; use paid models or Go from other clients"* → không cắm được `AI_NEWS_LLM_BASE_URL`/API key vào `translate.mjs` hay GitHub Actions; phải chạy qua OpenCode app/CLI (máy này `opencode` không có trên PATH) | Chưa có benchmark dịch EN→VI cho các model này; đa số là model coding/agent. DeepSeek V3.2 (bản cũ) trong Intento 2026: 52,2 lỗi/1.000 từ EN→VI (kém Claude 13,8, Gemini 22,1, DeepL 23,4) | "Free for a limited time", **không công bố hạn mức/ngày**, danh sách đổi liên tục (SubQ Savant 1.4, Seaglass Alpha, Tinsel Alpha, Beam Free đã bị bỏ trong tháng 12/2026). Dữ liệu: DeepSeek V4.1 Flash 1214 Free & Hy4.1 flash zero retention/không train; MiMo zero retention mặc định; Muse Ember giữ 30 ngày; Flint 1.1/Big Pickle/Iceman/Tidepool có thể dùng để cải thiện model; Nemotron bị NVIDIA ghi log. Tin RSS công khai thì không vướng quyền riêng tư. **Chỉ nên dùng thủ công/thử nghiệm**, không làm engine chính. |
| **OpenRouter free models** (`:free`) | 20 request/phút, 50 request/ngày (1.000/ngày sau khi nạp một lần $10) | Có (OpenAI-compatible) | Tùy model, không ổn định | Hợp thử nghiệm; dùng `AI_NEWS_LLM_BASE_URL=https://openrouter.ai/api/v1`. |
| **Qwen-MT free quota** (Alibaba Model Studio, vùng Singapore) | 1 triệu token **mỗi model** (qwen-mt-plus/flash/lite) cho tài khoản mới, hạn 90 ngày | Cần adapter riêng (`translation_options`), chưa có trong `translate.mjs` | Chưa có số độc lập cho vi; mạnh zh/ja/ko; có term intervention + translation memory | Bật "Free Quota Only" để tránh bị tính phí khi hết hạn mức. |
| **Tự host open-weight** (Hy-MT3-1.8B/7B/30B-A3B, Gemma 4) | Không phí API, không quota | Cần máy GPU/CPU khỏe hoặc batch riêng; tự dựng harness | Hy-MT3 mới, chưa có benchmark độc lập EN→VI; Gemma 4 35,3 lỗi/1.000 từ (Intento) | Hy-MT3-1.8B công bố Apache 2.0 (kiểm tra lại trước khi dùng thương mại); Hunyuan-MT-7B cũ dùng license cộng đồng (loại EU/UK/Hàn Quốc). |
| **DeepL API Free / Microsoft Translator F0** | DeepL: 500k ký tự/tháng (trang DeepL ghi API Free không còn mua được); Microsoft F0: 2M ký tự/tháng | Có | DeepL 23,4 lỗi/1.000 từ; Microsoft 67,9 (toàn cầu) | Không khuyến nghị làm engine chính. |
| **Google Translate endpoint free (hiện tại)** | $0 | Có (đang dùng) | Thấp nhất, không ngữ cảnh/glossary | Chỉ nên là fallback, không publish tự động. |

**Kết luận mục 8:** phương án miễn phí đáng dùng nhất cho pipeline là **Gemini API free tier** (gọi trực tiếp, có benchmark, đã có nhánh code). **OpenCode free models** tốt cho việc dịch thủ công/thử nghiệm không tốn tiền khi đang mở OpenCode, nhưng không đáp ứng 3 điều kiện của pipeline tự động: (1) không gọi được từ ngoài OpenCode, (2) không có quota ổn định/công bố, (3) chưa có bằng chứng chất lượng dịch tiếng Việt. Nếu vẫn muốn thử: lấy 5–10 bài thật đủ 6 ngôn ngữ, dịch bằng model OpenCode hiện tại rồi so blind với Gemini free/Google Translate trên tiêu chí sai nghĩa, thuật ngữ, thẻ HTML, văn phong.

**Nguồn mục 8:** aistudio.google.com/docs/pricing · opencode.ai/docs/console/models · opencode.ai/docs/models · opencode.ai/zen/v1/models · caprock.dev/guides/opencode-free-models · llmpriceindex.smelterlabs.ai/free-access/opencode-zen-free · alibabacloud.com/help/en/model-studio/new-free-quota · openrouter.ai/docs/api-reference/limits · inten.to/state-of-translation-automation.

## 9. Phương án được chọn (28/12/2026): dịch dần trong chat bằng model miễn phí của OpenCode

Người dùng chọn **không tự động hoá dịch thuật**: dịch thủ công **từng lô ngay trong phiên chat OpenCode** bằng model miễn phí đang dùng (**DeepSeek V4.1 Flash 1214 Free**), áp vào site sau mỗi lô. Không thêm API key, không gọi `translate.mjs`/Google Translate, không sửa engine dịch.

**Hệ quả kiến trúc:**
- Kho gốc `manifest.rawArticles` **nhỏ dần** khi bài được dịch xong và chuyển sang `manifest.articles` (cùng `id`). Vì vậy `manifest.raw` giữ mốc gốc bất biến: `originalCount: 756`, `originalSources: 28`, `originalSourceIds`, `originalLanguages` (6), `originalRegions`; thêm `translatedCount` động. `raw.count/withBody/summaryOnly/noContent/languages/regions/sources` phản ánh phần còn lại. Tổng `stats.totalItems` luôn = 756 + 13 = 769.
- Bài được promote giữ nguyên `id`, có `illustration` + SVG chủ đề trong `assets/illustrations/<id>.svg`, ảnh gốc tải về `assets/originals/<id>/` (tối đa 24 ảnh, fallback giữ URL gốc nếu tải lỗi/quá 6MB), `bodyHtml` đã sanitize theo allowlist, `translation: { engine, mode: 'chat', batch, sourceLang, sourceLangName, translatedBlocks, totalBlocks, failedBlocks: 0, translatedAt, disclaimer }`, `originalUrl`/`originalTitle`/`source` giữ nguyên; `untranslated` bị bỏ.
- `state.seen[url]` của bài được promote đổi `status: 'raw'` → `'published'`, bỏ `untranslated`, thêm `promotedAt` + `promotedBatch`; `state.runs`/`edition` không đổi.
- **Không đụng** `translate.mjs` (pipeline tự động giữ nguyên, vẫn Google endpoint/LLM key nếu sau này muốn dùng). Mục 5 "Đề xuất kiến trúc dịch" vẫn là hướng tương lai nếu chuyển sang tự động.

**Công cụ đã thêm:** `scripts/ai-news-daily/apply-translations.mjs` (+ `npm run news:apply-translations`, `npm run news:apply-translations:status`) — nhận file batch JSON `{ batch, engine, articles: [{ id, title, dek, category?, bodyHtml }] }`, kiểm tra bài gốc (`untranslated: true`), chặn ghi đè 13 bài legacy, kiểm tra độ dài thân, giữ đủ link gốc, chỉ cho phép ảnh có trong bài gốc, dựng minh họa bằng `illustrate.mjs`, cập nhật `articles/<id>.json`, `manifest.json`, `state.json` theo kiểu atomic; `--dry-run`, `--no-images`, `--status`, `--verbose`.

**Đã áp dụng:**
- `batch-001` (28/12/2026, 4 bài): `ifanr-bda5f1e8` (zh → Claude Opus 5.6 thử nghiệm video, 2.838 từ, 14/21 ảnh tải về, 7 ảnh lớn giữ URL gốc), `tmtpost-cbe0a5b6` (zh → DDR5/HBM), `kr36-c2cbc0ac` (zh → KUKA × Heyi Precision), `venturesquare-5aa9ebbc` (ko → SGA Solutions Zero Trust). Kết quả: **17 bài dịch** (13 legacy + 4 chat), kho gốc còn **752/756** (de 15 · en 511 · es 5 · ja 70 · ko 113 · zh 38), `state.seen` 752 raw + 17 published.
- Test cập nhật: `tests/e2e/ai-news-daily.spec.ts` kiểm tra mốc gốc 756/28/6 ngôn ngữ, `rawArticles.length + raw.translatedCount = 756`, bài `mode: 'chat'` có minh họa/engine/batch/nguồn gốc, id dịch và gốc rời nhau, `state.seen` chuyển trạng thái đúng.

**Lưu ý cho các lô sau:** ưu tiên bài mới, có thân feed dài (≥ 1.000 ký tự); giữ nguyên thẻ HTML gốc (`p`, `h2/h3/h4`, `strong`, `a`, `img`, `figure/figcaption`), dịch tiêu đề + sapo + toàn bộ thân, giữ tên riêng/số/ngày/URL; bài chỉ có tiêu đề/tóm tắt ngắn có thể dịch sau cùng.
