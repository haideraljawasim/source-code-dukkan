# Spec: discount codes for the year-end sale

## Goal
Make discount codes safe to use before the year-end sale: a code cannot be
stacked with itself, a code works through the end of its last day, and a cart
total can never go below zero. Every rejected code throws `DiscountError` with
a message that names the code.

## Context
- Discount logic is in `src/cart/applyDiscount.ts` (`applyDiscounts`).
- Catalog type `Discount` has `code`, `kind` ("percent" | "fixed"), `value`,
  optional `minTotalIqd`, optional `expiresAt` ("YYYY-MM-DD").
- Existing tests are in `src/cart/applyDiscount.test.ts`; add new tests at the
  bottom, replacing the `YOUR TESTS` placeholders.
- Amounts are in Iraqi dinars (IQD), whole numbers.
- Today the code returns 145800 for `EID10` typed three times on 200000, treats
  a code as expired for its whole last day, and can return a negative total.

## Behaviour
- **Duplicate codes:** the same code may be used at most once per cart.
  Entering the same code again throws `DiscountError` naming the code.
  Example: `applyDiscounts(200000, ["EID10", "EID10", "EID10"], ...)` throws,
  it does not return 145800. Comparison is on the exact code string
  (`eid10` is an unknown code, as today).
- **Different codes** may still be combined, as today.
- **Expiry:** `expiresAt` is the last valid day, in UTC, inclusive.
  - `today` on 2026-12-31 at any time (UTC) is valid for `expiresAt: "2026-12-31"`.
  - `today` on 2027-01-01 at any time (UTC) is expired and throws `DiscountError`.
  - A code with no `expiresAt` never expires.
  - Decision: UTC, so a code lasts until 03:00 Erbil time on the next day.
    This never cuts a code short for the customer.
- **Minimum cart:** `minTotalIqd` is checked against the original cart total
  (the `totalIqd` argument), not the total after earlier codes. If too small,
  throw `DiscountError`. This keeps the existing check unchanged.
- **Order:** codes apply in the order entered, as today (percent and fixed in
  sequence). Round to whole IQD with `Math.round` once at the end, as today.
- **Floor at zero:** after all codes are applied and rounded, a total below 0
  becomes 0 (not `-0`).
  Example: `applyDiscounts(20000, ["WELCOME"], ...)` with WELCOME fixed 25000
  and `minTotalIqd: 100000` still throws for minimum cart; with no minimum and
  fixed 25000 it returns 0.
- Unknown codes, expired codes, codes below minimum, and duplicates all throw
  `DiscountError`. No partial total is returned when a later code fails.

## Limits
- Do not add libraries.
- Do not change the exported signature or types in `src/cart/applyDiscount.ts`
  (`applyDiscounts`, `Discount`, `DiscountError`); other files import them.
- Only touch `src/cart/applyDiscount.ts` and `src/cart/applyDiscount.test.ts`.
- Do not change `src/cart/applyDiscount.ts` beyond discount rules, expiry,
  duplicates, and the zero floor.
- Not in this change: limiting one customer's use of a code across orders,
  a maximum number of codes per cart, or validating the catalog.

## Acceptance criteria
- [ ] `applyDiscounts(200000, ["EID10", "EID10"], catalog, midDecember)` throws
      `DiscountError` (same code twice is rejected).
- [ ] `EID10` (`expiresAt: "2026-12-31"`) works on 2026-12-31T23:59:59Z and
      throws on 2027-01-01T00:00:00Z.
- [ ] A fixed discount larger than the total returns `0`, never a negative number.
- [ ] `WELCOME` on a cart below 100000 throws `DiscountError`.
- [ ] The four existing tests pass unchanged (`EID10` on 200000 -> 180000;
      `WELCOME` -> 175000; unknown and expired codes throw).
- [ ] New tests cover: repeated code, last-day expiry, next-day expiry, a
      total floored at zero (using a test-only fixed code with no minimum),
      and minimum cart.

## Checks
Run: `npx eslint . && npx tsc --noEmit && npm test`
