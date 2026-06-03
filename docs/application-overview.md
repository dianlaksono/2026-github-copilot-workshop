# Procurement Management System — Application Overview

## Purpose

This system manages the procurement lifecycle for a company — from an employee's item request through to a confirmed purchase order. It provides traceability and control across three stages: Purchase Requisition (PR), Purchase Order (PO), and Goods Receipt (GR, schema only).

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend | Fastify + JavaScript (Node.js) |
| Frontend | Vue 3 + Vite |
| Database | PostgreSQL |
| API Style | REST JSON |
| Unit Tests | Jest |
| E2E Tests | Playwright |

---

## Database Schema

| Table | Purpose |
|-------|---------|
| `purchase_requisitions` | PR header — requester, department, title, status |
| `pr_lines` | Line items on a PR — item code, qty requested/allocated/received |
| `purchase_orders` | PO header — vendor name, status |
| `po_lines` | Line items on a PO — item code, qty ordered/received |
| `pr_line_allocations` | Joins PR lines to PO lines, tracks allocated qty |
| `goods_receipts` | GR header — schema defined, not yet implemented |

---

## API Endpoints

### Purchase Requisitions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/requisitions` | List all PRs |
| `POST` | `/api/requisitions` | Create a new PR (status: DRAFT) |
| `GET` | `/api/requisitions/:id` | Get PR detail with lines |
| `POST` | `/api/requisitions/:id/submit` | Submit PR (DRAFT → SUBMITTED) |
| `POST` | `/api/requisitions/:id/approve` | Approve PR (SUBMITTED → APPROVED) |
| `GET` | `/api/requisitions/open-lines` | List all open PR lines across approved PRs |
| `GET` | `/api/requisitions/:id/open-lines` | Get open lines for a specific PR |

### Purchase Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/purchase-orders` | List all POs |
| `POST` | `/api/purchase-orders` | Create a new PO with line allocations |
| `GET` | `/api/purchase-orders/:id` | Get PO detail with lines and allocations |
| `POST` | `/api/purchase-orders/:id/submit` | Submit PO (DRAFT → SUBMITTED) |
| `GET` | `/api/purchase-orders/:id/open-lines` | Get PO lines still open for goods receipt |

---

## Frontend Routes

| Path | Page |
|------|------|
| `/` | Dashboard — summary counts and recent activity |
| `/requisitions` | PR list |
| `/requisitions/new` | Create PR |
| `/requisitions/:id` | PR detail |
| `/purchase-orders` | PO list |
| `/purchase-orders/new` | Create PO |
| `/purchase-orders/:id` | PO detail |

---

## Status Lifecycles

**Purchase Requisition**

```
DRAFT → SUBMITTED → APPROVED
```

**Purchase Order**

```
DRAFT → SUBMITTED
```

**Goods Receipt** *(schema only — not yet implemented)*

```
DRAFT → POSTED
```

---

## Key Business Rules

- A PO can only be created from lines belonging to an **APPROVED** PR.
- The quantity allocated to a PO line must not exceed the PR line's remaining open quantity (`qty_requested − qty_allocated`).
- Over-allocation is prevented at the database level using `SELECT ... FOR UPDATE` row locks inside a transaction.
- Status transitions are strictly enforced — skipping a step is rejected with a `400` error.

---

## User Flow Chart

```mermaid
flowchart TD
    A([Employee]) --> B[Create Purchase Requisition]
    B --> C{PR valid?}
    C -- No --> B
    C -- Yes --> D[PR saved as DRAFT]
    D --> E[Submit PR]
    E --> F([Manager reviews PR])
    F --> G{Approved?}
    G -- No --> H[PR remains SUBMITTED\nor sent back]
    G -- Yes --> I[PR status: APPROVED]
    I --> J[Employee creates Purchase Order\nselects open PR lines + vendor]
    J --> K{Allocation valid?\nqty ≤ remaining qty}
    K -- No --> L[Error: over-allocation]
    K -- Yes --> M[PO saved as DRAFT\nPR lines qty_allocated updated]
    M --> N[Submit PO]
    N --> O[PO status: SUBMITTED]
    O --> P([Vendor receives order])
    P --> Q[/Goods Receipt — future scope/]
    Q --> R([Inventory updated\nPayment triggered])
```

---

## Sequence Diagram — PR to PO Flow

```mermaid
sequenceDiagram
    actor Employee
    actor Manager
    participant Frontend
    participant Backend
    participant DB as PostgreSQL

    Employee->>Frontend: Fill in PR title, lines, quantities
    Frontend->>Backend: POST /api/requisitions
    Backend->>DB: INSERT purchase_requisitions (DRAFT) + pr_lines
    DB-->>Backend: pr_id, pr_number
    Backend-->>Frontend: 201 Created { pr_number, status: DRAFT }
    Frontend-->>Employee: Redirect to PR detail page

    Employee->>Frontend: Click "Submit"
    Frontend->>Backend: POST /api/requisitions/:id/submit
    Backend->>DB: UPDATE status = SUBMITTED
    DB-->>Backend: OK
    Backend-->>Frontend: 200 { status: SUBMITTED }

    Manager->>Frontend: Open PR detail, click "Approve"
    Frontend->>Backend: POST /api/requisitions/:id/approve
    Backend->>DB: UPDATE status = APPROVED
    DB-->>Backend: OK
    Backend-->>Frontend: 200 { status: APPROVED }

    Employee->>Frontend: Navigate to Create PO\nselect approved PR lines + enter vendor
    Frontend->>Backend: POST /api/purchase-orders\n{ vendorName, lines: [{ prLineId, qtyOrdered }] }
    Backend->>DB: BEGIN TRANSACTION\nSELECT pr_lines FOR UPDATE\nValidate allocated_qty + qtyOrdered ≤ qty_requested
    alt Over-allocation detected
        DB-->>Backend: Validation fails
        Backend-->>Frontend: 400 Bad Request
        Frontend-->>Employee: Error message shown
    else Allocation valid
        Backend->>DB: INSERT purchase_orders (DRAFT)\nINSERT po_lines\nINSERT pr_line_allocations\nUPDATE pr_lines.qty_allocated\nCOMMIT
        DB-->>Backend: po_id, po_number
        Backend-->>Frontend: 201 Created { po_number, status: DRAFT }
        Frontend-->>Employee: Redirect to PO detail page
    end

    Employee->>Frontend: Click "Submit PO"
    Frontend->>Backend: POST /api/purchase-orders/:id/submit
    Backend->>DB: UPDATE status = SUBMITTED
    DB-->>Backend: OK
    Backend-->>Frontend: 200 { status: SUBMITTED }
    Frontend-->>Employee: PO detail shows SUBMITTED badge
```

---

## Project Structure

```
backend/
  src/
    app.js                        # Fastify app setup, plugin registration
    routes/
      requisition-routes.js       # PR REST endpoints
      purchase-order-routes.js    # PO REST endpoints
    services/
      requisition-service.js      # PR business logic
      purchase-order-service.js   # PO business logic (incl. allocation)
  tests/                          # Jest unit tests

frontend/
  src/
    api.js                        # Centralised fetch wrapper for all API calls
    router/index.js               # Vue Router route definitions
    pages/
      DashboardPage.vue
      RequisitionListPage.vue
      RequisitionCreatePage.vue
      RequisitionDetailPage.vue
      PurchaseOrderListPage.vue
      PurchaseOrderCreatePage.vue
      PurchaseOrderDetailPage.vue
    components/
      PoHeaderForm.vue            # Vendor name input for PO creation
      PoLineTable.vue             # Line item selector for PO creation

db/
  migrations/
    001_init_procurement_mvp.sql  # Schema: all 6 tables
  seeds/
    002_seed_procurement_mvp.sql  # Sample data: 3 PRs, 1 PO

tests/
  e2e/                            # Playwright end-to-end tests
```
