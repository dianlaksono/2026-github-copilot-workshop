# PO Backlog — Implementation Runbook

## Current State
- Backend (routes, service, Jest tests): **complete**
- Frontend (pages, router, api.js): **not started**

---

## Task Sequence

### Phase 1 — API Client
File: `frontend/src/api.js`

- [ ] 1. Add `listPurchaseOrders()` → `GET /api/purchase-orders`
- [ ] 2. Add `createPurchaseOrder(payload)` → `POST /api/purchase-orders`
- [ ] 3. Add `getPurchaseOrder(id)` → `GET /api/purchase-orders/:id`
- [ ] 4. Add `submitPurchaseOrder(id)` → `POST /api/purchase-orders/:id/submit`
- [ ] 5. Add `getPurchaseOrderOpenLines(id)` → `GET /api/purchase-orders/:id/open-lines`

**Checkpoint 1:** Each method returns data from backend (verify in browser network tab)

---

### Phase 2 — Router
File: `frontend/src/router/index.js`

- [ ] 6. Add route `/purchase-orders` → `PurchaseOrderListPage`
- [ ] 7. Add route `/purchase-orders/new` → `PurchaseOrderCreatePage`
- [ ] 8. Add route `/purchase-orders/:id` → `PurchaseOrderDetailPage`

**Checkpoint 2:** All 3 routes navigate without 404 in browser

---

### Phase 3 — Pages
Templates: mirror existing PR pages in `frontend/src/pages/`

- [ ] 9. Create `PurchaseOrderListPage.vue` — table with `po_number`, `vendor_name`, `status` badge; "New PO" button; row click → detail
- [ ] 10. Create `PurchaseOrderCreatePage.vue` — vendor name input + approved PR selector → load open PR lines → qty/price per line → POST on submit
- [ ] 11. Create `PurchaseOrderDetailPage.vue` — PO header, lines table, "Submit" button visible only when status is `DRAFT`

**Checkpoint 3:** Full manual flow — create PO from seed approved PR → submit → detail shows `SUBMITTED`

---

### Phase 4 — Dashboard Link
File: `frontend/src/pages/DashboardPage.vue`

- [ ] 12. Add PO navigation card following existing PR card pattern

**Checkpoint 4:** Dashboard shows PO link, clicking navigates to PO list

---

### Phase 5 — E2E Test
File: `tests/e2e/po-module.spec.js`

- [ ] 13. Navigate to PO list page
- [ ] 14. Create PO from seed-approved PR (dynamic lookup, no hardcoded IDs)
- [ ] 15. Submit PO
- [ ] 16. Assert detail page shows status `SUBMITTED`

**Checkpoint 5:** `npx playwright test` passes

---

## Implementation Quality Checklist

### Code
- [ ] Route handler is thin — business logic lives in a service function
- [ ] All inputs validated at the API boundary with clear error messages (400 for bad input, 404 for not found)
- [ ] No raw SQL string concatenation — use parameterized queries
- [ ] No `console.log` left in committed code
- [ ] File is short and readable; split if it exceeds ~150 lines

### Business Rules (PO-specific)
- [ ] PO can only be created from an approved PR
- [ ] Allocated qty per PO line does not exceed PR line remaining qty
- [ ] Status transitions are enforced: `DRAFT` → `SUBMITTED` only
- [ ] `open-lines` endpoint returns only lines with remaining qty > 0

### Testing
- [ ] Jest unit test covers the happy path for each new service function
- [ ] Jest unit test covers the key rejection case (e.g., over-allocation, invalid status)
- [ ] Playwright E2E test covers the main PO flow (create → submit → verify detail page)
- [ ] Tests do not depend on hardcoded IDs — use seed data references or dynamic lookup

### UI
- [ ] New page follows existing component and layout patterns from the baseline
- [ ] Only CSS variables from `styles.css` used — no hardcoded colors or font sizes
- [ ] No emojis in UI text or labels
- [ ] Navigation route added to `router/index.js` if a new page was created

### Documentation
- [ ] No new markdown files created unless explicitly requested
- [ ] `docs/plan.md` remains the single source of truth for API contracts
- [ ] Commit messages are concise, imperative, and free of emojis

---

## Scope Boundary

| Area | Status |
|---|---|
| PO backend (routes + service + Jest) | Done — no changes needed |
| PR module | Done — no changes needed |
| GR module | Out of scope |
| Bookmark feature | Post-backlog, GitHub Issue only |

## Local Run Commands

```bash
# Start DB
docker compose up -d db

# Start backend
cd backend && npm run dev

# Start frontend
cd frontend && npm run dev

# Run unit tests
cd backend && npm test

# Run E2E tests
npx playwright test
```
