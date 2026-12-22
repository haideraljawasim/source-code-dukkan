## Project

Case A: Dukkan, a fictional online electronics shop in Erbil, Iraq, selling phones, laptops and accessories. Prices are bought in USD and sold in IQD; customers pay by card or cash on delivery.

TypeScript on Node.js (ESM, strict mode), tested with Vitest. No build step; `tsconfig.json` has `noEmit: true` and only covers `src/`.

## Commands

Run all checks before finishing (same as `.github/workflows/ci.yml`):

- `npm install` (once)
- `npx eslint .` - lint (`week*/` is ignored)
- `npx tsc --noEmit` - type check
- `npm test` - all tests (`npx vitest run`)
- `npx vitest run src/<folder>` - tests for one module

Tests live next to each module as `<module>.test.ts`. Add new tests at the bottom, replacing the `YOUR TESTS` placeholders.

## Modules (`src/`)

- `src/pricing/convertPrice.ts` - USD→IQD conversion. Caches the rate for 10 minutes; rounds to nearest 250 IQD per unit.
- `src/cart/applyDiscount.ts` - applies discount codes (percent or fixed, optional min total and expiry) in order.
- `src/checkout/placeOrder.ts` - charges via `PaymentGateway`, retries up to 3 times on any error, saves via `OrderStore`.
- `src/delivery/estimateDelivery.ts` - delivery days by city, skips Fridays, formats arrival date in UTC.

Each module has a `.test.ts` file with a fake gateway/fetcher/store. Prefer fakes over mocks.

## Conventions

- Keep changes small and focused: one task, one spec, one small change.
- Do not add dependencies without checking what is already installed; CI fails on lockfile mismatch.
- Money and checkout code is sensitive. Be careful with rounding, retries, duplicate charges, and refunds.
- `week3/`–`week7/` contain course material and patches, not application code. ESLint ignores them; leave them untouched unless a task explicitly refers to them.