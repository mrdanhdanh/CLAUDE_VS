> 🤖 Auto-log bởi auto-learn.mjs — 2026-10-01T20:20:06.064Z
> **Error:** `node --check .github/harness/scripts/entangle.mjs reports Duplicate LENS_METHOD binding`
> **File:** `.github/harness/scripts/entangle.mjs`
> **Title:** entangle changed scan duplicate lens constant

> 🔁 **RADAR TÁI LẬP** — đối chiếu KN + bug cũ thấy nghi vấn:
> - 🔁 NGHI TÁI LẬP **[KN-015]** (score 89.8): GitHub Pages deploy fail — 2 workflows cùng `github-pages` env + eval-gate Node 18 CJS
> - 🔁 NGHI TÁI LẬP **[KN-037]** (score 65.8): Evals Gap — "single biggest predictor" là evals discipline (Andrew Ng, Agentic AI Playbook 2026)
> - 🔁 NGHI TÁI LẬP **[KN-053]** (score 64.6): `git checkout HEAD -- <file>` revert nhầm refactor chưa commit — recover bằng VS Code Local History
> - 🔁 NGHI TÁI LẬP **bug cũ `2026-09-13-git-checkout-head-revert-nham-refactor-chua-commit`** (score 66.5): git checkout HEAD -- revert nhầm refactor chưa commit của auto-learn.mjs
> - 🔁 NGHI TÁI LẬP **bug cũ `2026-09-23-p0-detection-egress-slop-gate-regression`** (score 52.6): P0 detection egress slop gate regression
> - 🔁 NGHI TÁI LẬP **bug cũ `2026-09-14-orchard-verify-train-trong-harness-that-stand-in-m`** (score 51.4): Orchard verify-train trong harness that - stand-in mismatch
> → Đọc **Cách phòng tránh** trong `docs/knowleged.md` TRƯỚC khi fix. Nếu là tái lập thật: ghi rõ "tái lập của KN-015" + **vì sao lưới cũ không bắt được** → nâng lưới (Guard) rồi mới fix.
# Bug: entangle changed scan duplicate lens constant

## Meta

- **Slug:** `2026-10-01-entangle-changed-scan-duplicate-lens-constant`
- **Ngày:** 2026-10-01
- **Severity:** `minor`
- **Detection:** `unknown`
- **Layer:** `code`
- **Reporter:** auto-learn (auto-log)
- **Related KN:** `—`
- **Tags:** `build` `entangle` `ci`
- **Guard:** `—`
- **Status:** `fixed`

---

## 1. Reproduce

### Steps
1. Chạy `node --check .github/harness/scripts/entangle.mjs` trên working tree lúc 2026-10-01T20:20:06Z (giữa lúc đang sửa `--changed` scan, chưa commit).
2. Lỗi: `Duplicate LENS_METHOD binding` — `const LENS_METHOD` bị khai báo 2 lần trong lúc edit dở.

### Expected vs Actual
- **Expected:** `node --check` exit 0.
- **Actual (lúc auto-log):** syntax error duplicate `const LENS_METHOD`.
- **Hiện tại (2026-12-27):** không tái lập — `node --check` exit 0 trên cả HEAD lẫn working tree; chỉ còn đúng 1 `const LENS_METHOD`.

### Evidence
```
node --check .github/harness/scripts/entangle.mjs   → exit=0 (2026-12-27)
Select-String entangle.mjs -Pattern 'const LENS_METHOD'
  working tree: line 528 (1 match)
  HEAD:         line 352 (1 match)
```

### Environment
- Branch: `main`
- Commit: `ad0b3bb`
- OS: Windows (pwsh 7)

---

## 2. Root Cause (5 Whys)

- **File:Line:** `.github/harness/scripts/entangle.mjs` (const `LENS_METHOD`)
- **Why 1:** Trong lúc thêm `--changed` scan, `const LENS_METHOD` bị thêm trùng trong working tree chưa commit.
- **Why 2:** `auto-learn log` chạy `node --check` ngay giữa lúc edit dở nên bắt được trạng thái transient.
- **Why 3 (Root):** Draft auto-log không được phân loại lại sau khi lỗi transient tự hết → nằm lại thành draft `open`.
- **Impact:** Không ảnh hưởng runtime/CI (lỗi không có trong commit nào); chỉ làm `auto-learn status` báo 1 draft → `status.health=warn`.
- **Confidence:** `HIGH` (verify trực tiếp bằng `node --check` + grep 1 match).

---

## 3. Fix

- **Approach:** Không cần sửa code — lỗi đã hết; đóng draft bằng bằng chứng verify.
- **Files Changed:** `—` (chỉ cập nhật bug.md này)
- **Non-Goals:** Không sửa `auto-learn.mjs` trong lần này.
- **Fix Confidence:** `HIGH`

---

## 4. Verification

- [x] Re-run `node --check .github/harness/scripts/entangle.mjs` → exit 0
- [x] Grep `const LENS_METHOD` → 1 khai báo duy nhất (working tree + HEAD)
- [x] `node --check` trên HEAD version → exit 0

**Kết quả:**
```
node --check .github/harness/scripts/entangle.mjs  → exit=0
```

---

## 5. Lesson (1 câu)

> Auto-log bắt lỗi syntax transient giữa lúc edit dở → sau khi verify `node --check` pass, chốt draft thay vì để tồn.

---

## 6. Prevention

- **Cách phòng tránh lần sau:** Khi thấy draft auto-log, verify lại bằng `node --check`/repro trước; nếu không tái lập → đóng `fixed`/`wontfix` kèm bằng chứng.
- **Guard (lưới chống tái lập — KN-056):** `—` (minor, không bắt buộc).
