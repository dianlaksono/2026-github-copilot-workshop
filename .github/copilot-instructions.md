# Copilot Instructions for This Workshop

## Objective
Build a procurement management system with core modules for Purchase Requisition (PR), Purchase Order (PO), and Goods Receipt (GR).
A procurement system manages how a company buys things, with control and traceability from request to receiving.

The modules for a MVP (minimum viable product) procurement system include:
- **Purchase Requisition (PR)**: Employees request items/services, which are reviewed and approved by managers.
- **Purchase Order (PO)**: Approved requisitions are converted into purchase orders sent to suppliers, tracking order details and status.
- **Goods Receipt (GR)**: When items are delivered, a goods receipt is created to confirm what was received, update inventory, and trigger payment.

In this workshop, we focus on using a prebuilt baseline and a add a backlog sprint.

Reference plan: `docs/plan.md`.

## Scope Constraints (Strict)
- Baseline provided in repo: database schema + Home/Dashboard + PR module (list/create/detail + required PR APIs).
- Participant implementation scope: PO module only (PO list/create/detail + PO APIs + PO validations).
- GR module is a further exploration module — full specification in `docs/runbook-gr.md`.
- Keep business scope minimal and teachable.
- Avoid enterprise-only features (SSO, workflow engine, reporting, notifications, advanced compliance).
- Prefer clarity and small modules over abstraction-heavy architecture.

## Technology Decisions (Do Not Change)
- Backend: Fastify + JavaScript
- API style: REST JSON
- Database: PostgreSQL (Docker local)
- Frontend: Vue 3 + Vite + JavaScript
- Unit test: Jest
- E2E test: Playwright
- Do not use Prisma.

## API Requirements
- Maintain compatibility with endpoints listed in `docs/plan.md`.
- For participant backlog, prioritize PO endpoints:
	- `POST /api/purchase-orders`
	- `POST /api/purchase-orders/:id/submit`
	- `GET /api/purchase-orders/:id`
	- `GET /api/purchase-orders/:id/open-lines`
- Enforce PO rule: allocation qty <= PR line remaining qty.
- GR endpoints/rules (further exploration): follow `docs/runbook-gr.md` for full API contracts and business rules.
  - GR can only be created from a SUBMITTED PO
  - `qtyReceived` per GR line must be > 0 and ≤ `qty_open_for_gr` of the PO line
  - Status transition: `DRAFT` → `POSTED` only
  - On post: update `po_lines.qty_received` and `pr_lines.qty_received`

## Code Style Guidance
- Keep files short and readable for workshop participants.
- Use explicit naming; avoid clever patterns.
- Include basic request validation and clear error responses.
- Favor service functions for business rules and thin route handlers.

## Testing Expectations
- Add focused Jest tests for PO business validations (especially over-allocation and status transition).
- Add Playwright coverage focused on PO pages/flow integrated with existing baseline PR data.
- For GR module (further exploration): add Jest tests for over-receipt guard and status transition; add Playwright covering the PO Detail → GR Create → GR Detail → Post GR flow.
- Do not over-invest in test framework complexity.

## User Interface Guidelines
- Follow the existing UI patterns established in the baseline for consistency.
- Always respect the CSS variables set in the baseline for colors, spacing, and typography.
- Never use emojis in the UI or commit messages. Create a custom SVG icon if needed for visual emphasis.

## Optional Extension
- Bookmark feature (PR|PO|GR) is an optional post-backlog exercise and should be driven via GitHub Issue creation workflow.

## Workshop-First Principle
When there is a trade-off between production robustness and workshop clarity, choose workshop clarity.

---

## Implementation Quality Checklist

Use this checklist before considering any task complete.

### Code
- [ ] Route handler is thin — business logic lives in a service function
- [ ] All inputs validated at the API boundary with clear error messages (400 for bad input, 404 for not found)
- [ ] No raw SQL string concatenation — use parameterized queries
- [ ] No `console.log` left in committed code
- [ ] File is short and readable; split if it exceeds ~150 lines

### Business Rules (PO-specific)
- [ ] PO can only be created from an approved PR
- [ ] Allocated qty per PO line does not exceed PR line remaining qty
- [ ] Status transitions are enforced: `draft` → `submitted` only
- [ ] `open-lines` endpoint returns only lines with remaining qty > 0

### Business Rules (GR-specific — further exploration)
- [ ] GR can only be created from a SUBMITTED PO
- [ ] `qtyReceived` per GR line does not exceed `qty_open_for_gr` (`qty_ordered - qty_received`)
- [ ] Status transition enforced: `DRAFT` → `POSTED` only
- [ ] On post: `po_lines.qty_received` incremented for each GR line
- [ ] On post: `pr_lines.qty_received` updated via `pr_line_allocations` join

### Testing
- [ ] Jest unit test covers the happy path for each new service function
- [ ] Jest unit test covers the key rejection case (e.g., over-allocation, invalid status)
- [ ] Playwright E2E test covers the main PO flow (create → submit → verify detail page)
- [ ] Playwright E2E test covers the GR flow (PO Detail → create GR → post GR → verify qty_received updated) — further exploration
- [ ] Tests do not depend on hardcoded IDs — use seed data references or dynamic lookup

### UI
- [ ] New page follows existing component and layout patterns from the baseline
- [ ] Only CSS variables from `styles.css` used — no hardcoded colors or font sizes
- [ ] No emojis in UI text or labels
- [ ] Navigation route added to `router/index.js` if a new page was created

### Documentation
- [ ] No new markdown files created unless explicitly requested
- [ ] `docs/plan.md` remains the single source of truth for API contracts
- [ ] GR module specification is in `docs/runbook-gr.md`
- [ ] Commit messages are concise, imperative, and free of emojis
