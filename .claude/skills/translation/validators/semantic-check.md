# Semantic & Technical Check

Thứ tự kiểm tra:
1. **Semantic** — bản dịch đúng ý nghĩa gốc, không thêm/bớt/đổi logic.
2. **Technical** — khái niệm kỹ thuật có bản chất đúng, không dịch sai quan hệ (nguyên nhân–kết quả, điều kiện, phủ định).
3. **Completeness** — không bỏ sót câu, mục, chú thích.
4. **Fluency** — tiếng Việt tự nhiên, đúng văn phong loại tài liệu.

Đánh dấu `[CẦN XÁC MINH]` cho nội dung không đủ cơ sở; phân biệt FACT / INFERENCE / ASSUMPTION / UNKNOWN.

Severity:
- CRITICAL: sai lệch làm thay đổi bản chất kỹ thuật hoặc gây hiểu sai nghiêm trọng.
- HIGH: sai thuật ngữ hoặc sai ý nghĩa quan trọng.
- MEDIUM: diễn đạt chưa chính xác hoặc thiếu nhất quán.
- LOW: lỗi văn phong hoặc lựa chọn từ ngữ.

Khi phát hiện lỗi: vị trí → đối chiếu nguồn → nguyên nhân → sửa → kiểm tra lại phần bị ảnh hưởng.
