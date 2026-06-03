# Runbook: Goods Receipt (GR) Module

## Overview

The GR module records physical goods received against a submitted Purchase Order.
Each GR is tied to one PO. Posting a GR updates `qty_received` on `po_lines` and `pr_lines`.

---

## Page Flow

Based on the navigation model in `docs/plan.md`:

```
Home/Dashboard → GR List Page → GR Create Page → GR Detail Page → PR Detail Page
                              → GR Detail Page
PO Detail Page → GR Create Page
```

| Page | Route | Entry Points |
|------|-------|--------------|
| GR List | `/goods-receipts` | Navbar, Home/Dashboard |
| GR Create | `/goods-receipts/new` | GR List (New GR button), PO Detail (Create GR button — passes `poId`) |
| GR Detail | `/goods-receipts/:id` | GR List (row click), after create |

**Key navigation notes:**
- GR Create is accessible from **PO Detail page** with `poId` pre-filled as a query parameter — user skips PO selection
- GR Create is also accessible from **GR List** where user must select the PO first
- GR Detail page has a back link to **PR Detail page** (to show updated fulfillment quantities)

---

## Status Flow

```
GR: DRAFT → POSTED
```

Parallel context:
```
PR: DRAFT → SUBMITTED → APPROVED
                              ↓
PO: DRAFT → SUBMITTED
                 ↓
GR: DRAFT → POSTED → (PR Detail shows updated qty_received)
```

---

## Database Schema (already in migration)

| Table | Key Columns |
|-------|-------------|
| `goods_receipts` | id, gr_number, po_id, status (`DRAFT`\|`POSTED`), receipt_date, notes |
| `gr_lines` | id, gr_id, po_line_id, line_no, qty_received, actual_site_code |

**Seed data available:** `GR-2026-0001` (DRAFT) — partial receipt of 5 bearings from `PO-2026-0001`.

---

## Business Rules

- GR can only be created from a PO with status `SUBMITTED`
- `qty_received` per GR line must be > 0 and ≤ `qty_open_for_gr` (`qty_ordered - qty_received` on the PO line)
- Status transition: `DRAFT` → `POSTED` only
- On post: `po_lines.qty_received += gr_line.qty_received` for each line
- On post: `pr_lines.qty_received` updated via `pr_line_allocations` join
- GR number format: `GR-2026-XXXX` (sequential, zero-padded)

---

## API Contracts

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/goods-receipts` | List all GRs |
| `GET` | `/api/goods-receipts/:id` | Fetch GR with header + lines |
| `POST` | `/api/goods-receipts` | Create GR draft from open PO lines |
| `POST` | `/api/goods-receipts/:id/post` | Post GR (DRAFT → POSTED) |

---

### GET /api/goods-receipts

Returns all GR headers ordered by `created_at` descending.

**Response 200**
```json
{
  "items": [
    {
      "id": "a1b2c3d4-...",
      "grNumber": "GR-2026-0001",
      "poId": "f9e8d7c6-...",
      "status": "DRAFT",
      "receiptDate": "2026-06-01",
      "notes": "First delivery",
      "createdAt": "2026-06-01T08:00:00.000Z",
      "updatedAt": "2026-06-01T08:00:00.000Z"
    }
  ]
}
```

---

### GET /api/goods-receipts/:id

Returns full GR detail including header, lines, and PO reference.

**Response 200**
```json
{
  "id": "a1b2c3d4-...",
  "grNumber": "GR-2026-0001",
  "poId": "f9e8d7c6-...",
  "poNumber": "PO-2026-0001",
  "status": "DRAFT",
  "receiptDate": "2026-06-01",
  "notes": "First delivery",
  "createdAt": "2026-06-01T08:00:00.000Z",
  "updatedAt": "2026-06-01T08:00:00.000Z",
  "lines": [
    {
      "id": "line-uuid-...",
      "lineNo": 1,
      "poLineId": "po-line-uuid-...",
      "itemCode": "BRG-6205",
      "itemName": "Bearing 6205",
      "qtyReceived": 5,
      "uom": "PCS",
      "actualSiteCode": "WH-JKT"
    }
  ]
}
```

**Response 404**
```json
{ "message": "Goods receipt not found" }
```

---

### POST /api/goods-receipts

Creates a new GR in `DRAFT` status from open PO lines.

**Request Body**
```json
{
  "poId": "f9e8d7c6-...",
  "receiptDate": "2026-06-03",
  "notes": "Partial delivery — first batch",
  "lines": [
    {
      "poLineId": "po-line-uuid-...",
      "qtyReceived": 5,
      "actualSiteCode": "WH-JKT"
    }
  ]
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `poId` | string (UUID) | Yes | Must reference a PO with status `SUBMITTED` |
| `receiptDate` | string (ISO date) | Yes | Date goods were physically received |
| `notes` | string | No | Free-text remarks |
| `lines` | array | Yes | At least one line required |
| `lines[].poLineId` | string (UUID) | Yes | Must reference an open PO line |
| `lines[].qtyReceived` | number | Yes | Must be > 0 and ≤ `qtyOpenForGr` of the PO line |
| `lines[].actualSiteCode` | string | Yes | Actual warehouse/site where goods were received |

**Response 201**
```json
{
  "id": "a1b2c3d4-...",
  "grNumber": "GR-2026-0002",
  "poId": "f9e8d7c6-...",
  "poNumber": "PO-2026-0001",
  "status": "DRAFT",
  "receiptDate": "2026-06-03",
  "notes": "Partial delivery — first batch",
  "createdAt": "2026-06-03T10:00:00.000Z",
  "updatedAt": "2026-06-03T10:00:00.000Z",
  "lines": [
    {
      "id": "line-uuid-...",
      "lineNo": 1,
      "poLineId": "po-line-uuid-...",
      "itemCode": "BRG-6205",
      "itemName": "Bearing 6205",
      "qtyReceived": 5,
      "uom": "PCS",
      "actualSiteCode": "WH-JKT"
    }
  ]
}
```

**Response 422 — PO not SUBMITTED**
```json
{ "message": "PO must be SUBMITTED before a goods receipt can be created" }
```

**Response 422 — Over-receipt**
```json
{ "message": "lines[0]: qty_received 15 exceeds qty open for GR 8" }
```

**Response 422 — Invalid qty**
```json
{ "message": "lines[0].qtyReceived must be greater than 0" }
```

**Response 404 — PO line not found**
```json
{ "message": "lines[0]: PO line not found" }
```

---

### POST /api/goods-receipts/:id/post

Transitions GR from `DRAFT` to `POSTED`. Updates `po_lines.qty_received` and `pr_lines.qty_received`.

**Request Body** — none required

**Response 200**
```json
{
  "id": "a1b2c3d4-...",
  "grNumber": "GR-2026-0001",
  "poId": "f9e8d7c6-...",
  "poNumber": "PO-2026-0001",
  "status": "POSTED",
  "receiptDate": "2026-06-01",
  "notes": "First delivery",
  "createdAt": "2026-06-01T08:00:00.000Z",
  "updatedAt": "2026-06-03T10:30:00.000Z",
  "lines": [
    {
      "id": "line-uuid-...",
      "lineNo": 1,
      "poLineId": "po-line-uuid-...",
      "itemCode": "BRG-6205",
      "itemName": "Bearing 6205",
      "qtyReceived": 5,
      "uom": "PCS",
      "actualSiteCode": "WH-JKT"
    }
  ]
}
```

**Response 404**
```json
{ "message": "Goods receipt not found" }
```

**Response 422 — Already posted**
```json
{ "message": "Only DRAFT goods receipt can be posted" }
```

---

### Summary: HTTP Status Codes

| Code | Condition |
|------|-----------|
| 200 | Success (GET, POST /:id/post) |
| 201 | GR created successfully |
| 404 | GR or PO not found |
| 422 | PO status is not `SUBMITTED` |
| 422 | `qtyReceived` exceeds `qty_open_for_gr` |
| 422 | `qtyReceived` <= 0 |
| 422 | Attempting to post a GR that is already `POSTED` |
| 422 | Missing required fields (`poId`, `lines`, etc.) |

---

## Implementation Checklist

### Phase 1 — Backend

- [ ] Create `backend/src/services/goods-receipt-service.js`
  - [ ] `listGoodsReceipts(db)` — query all GR headers
  - [ ] `getGoodsReceiptById(db, id)` — fetch header + lines with PO info
  - [ ] `createGoodsReceipt(db, payload)` — validate PO status, check over-receipt, insert header + lines in DB transaction
  - [ ] `postGoodsReceipt(db, id)` — transition DRAFT→POSTED, update `po_lines.qty_received` + `pr_lines.qty_received`
  - [ ] `mapHeader()` and `mapLine()` mappers (camelCase output)
  - [ ] `validateCreatePayload()` — validate poId, lines array, qty constraints
- [ ] Create `backend/src/routes/goods-receipt-routes.js`
  - [ ] `GET /api/goods-receipts`
  - [ ] `GET /api/goods-receipts/:id`
  - [ ] `POST /api/goods-receipts`
  - [ ] `POST /api/goods-receipts/:id/post`
  - [ ] Thin handlers — business logic delegated to service
- [ ] Register route plugin in `backend/src/app.js`

### Phase 2 — Frontend

- [ ] Create `frontend/src/pages/GoodsReceiptListPage.vue`
  - [ ] Table with columns: GR Number, PO Number, Status, Receipt Date
  - [ ] "New GR" button → navigate to create page
  - [ ] Status badge with CSS variable–based colors
- [ ] Create `frontend/src/pages/GoodsReceiptCreatePage.vue`
  - [ ] Accept optional `poId` query param (passed from PO Detail page)
  - [ ] If `poId` present: skip PO selection, load open lines directly via `GET /api/purchase-orders/:id/open-lines`
  - [ ] If no `poId`: show dropdown of SUBMITTED POs for user to select
  - [ ] Input `qty_received` per line (max = `qtyOpenForGr`)
  - [ ] `actualSiteCode` pre-filled from PO line, editable
  - [ ] Client-side validation before submit
  - [ ] On success: redirect to GR Detail page
- [ ] Create `frontend/src/pages/GoodsReceiptDetailPage.vue`
  - [ ] Card panel for GR header (GR Number, PO Number, Status, Receipt Date)
  - [ ] Table for GR lines (Line, Item Code, Item Name, QTY Received, Site)
  - [ ] "Post GR" button visible only when status is `DRAFT`
  - [ ] Back link to PR Detail page (to confirm updated `qty_received`)
- [ ] Update `frontend/src/api.js` — add GR functions:
  - [ ] `listGoodsReceipts()`
  - [ ] `getGoodsReceipt(id)`
  - [ ] `createGoodsReceipt(payload)`
  - [ ] `postGoodsReceipt(id)`
- [ ] Update `frontend/src/router/index.js` — add routes:
  - [ ] `/goods-receipts` → GoodsReceiptListPage
  - [ ] `/goods-receipts/new` → GoodsReceiptCreatePage (reads `?poId=` query param)
  - [ ] `/goods-receipts/:id` → GoodsReceiptDetailPage (props: true)
- [ ] Add "Goods Receipts" nav link in App.vue or navbar component

### Phase 3 — Tests

- [ ] Create `backend/tests/services/goods-receipt-service.test.js`
  - [ ] Happy path: `createGoodsReceipt` with SUBMITTED PO
  - [ ] Reject: PO status is DRAFT → 422
  - [ ] Reject: `qtyReceived` > `qty_open_for_gr` → 422 "over-receipt"
  - [ ] Happy path: `postGoodsReceipt` DRAFT → POSTED
  - [ ] Reject: posting an already POSTED GR → 422
  - [ ] Use mock DB pattern from `purchase-order-service.test.js`
- [ ] Create `tests/gr-module.spec.js` (Playwright E2E)
  - [ ] Navigate to GR list from navbar
  - [ ] Create GR from PO Detail page of `PO-2026-0001` (seed) — uses `?poId=` flow
  - [ ] Verify open PO lines load automatically (no PO selection step)
  - [ ] Fill `qtyReceived`, save as draft
  - [ ] Verify GR appears in list with status DRAFT
  - [ ] Open GR detail, click Post GR, verify status changes to POSTED
  - [ ] Verify back link navigates to PR Detail with updated qty_received
  - [ ] Negative: input qty > open qty → error message displayed

---

## Verification Steps

1. `cd backend && npm test` — all Jest tests pass including GR service tests
2. `docker compose up -d` → `npm run dev` at project root → open `http://localhost:5173`
3. Navigate to Goods Receipts, create a GR from `PO-2026-0001`
4. Post GR → status changes to POSTED; verify `qtyReceived` updated on PO detail page
5. `npx playwright test tests/gr-module.spec.js` — all E2E tests pass
6. Attempt `qtyReceived > qty_open_for_gr` via API → confirm 422 response

---

## Files to Create / Modify

| File | Action |
|------|--------|
| `backend/src/services/goods-receipt-service.js` | Create |
| `backend/src/routes/goods-receipt-routes.js` | Create |
| `backend/src/app.js` | Edit — register route plugin |
| `frontend/src/pages/GoodsReceiptListPage.vue` | Create |
| `frontend/src/pages/GoodsReceiptCreatePage.vue` | Create |
| `frontend/src/pages/GoodsReceiptDetailPage.vue` | Create |
| `frontend/src/api.js` | Edit — add GR API functions |
| `frontend/src/router/index.js` | Edit — add GR routes |
| `frontend/src/App.vue` (or navbar) | Edit — add nav link |
| `backend/tests/services/goods-receipt-service.test.js` | Create |
| `tests/gr-module.spec.js` | Create |

---

## Out of Scope

- GR reversal / cancellation
- Multi-GR partial receipt is supported by schema but not explicitly in create flow
- Email/push notifications on post
- SSO or advanced approval workflow
