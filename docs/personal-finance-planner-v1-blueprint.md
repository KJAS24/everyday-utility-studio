# Personal Finance Planner — V1 Product & Engineering Blueprint

**Project:** Everyday Utility Studio  
**Product area:** Personal Finance Planner  
**Version:** V1 blueprint  
**Initial market:** India  
**Default currency:** INR (₹)  
**Architecture:** Browser-local, static-site compatible, international-ready core  
**Status:** Planning baseline; not an implementation or financial-advice product

## 1. Product vision

Help an individual or household understand their current financial position, organize income and expenses, record assets and liabilities, understand their investments at a basic level, and explore how different savings and investment assumptions could affect their future.

V1 must be approachable to a first-time personal-finance user. Advanced wealth-management features should be added progressively on top of a stable, extensible financial data model.

### Product principles

1. **Clarity before complexity:** plain-language labels, helpful examples and progressive disclosure.
2. **User-controlled data:** financial records remain in the user's browser in V1.
3. **Transparent calculations:** show formulas, dates, assumptions and limitations where material.
4. **No false certainty:** projections are scenarios, not forecasts or guarantees.
5. **No hidden advice:** do not rank or recommend financial products or tell a user to buy/sell an investment.
6. **International-ready design:** separate currency, locale and jurisdiction rules from the core data model.
7. **Free-first:** no paid infrastructure, mandatory account, server-side financial storage or bank integration in V1.

## 2. V1 user outcomes

A user should be able to answer:

- What do I own and what do I owe?
- What is my current net worth?
- How much money comes in and goes out each month?
- How much am I saving, and what is my savings rate?
- What investments and other assets do I currently hold?
- If I set aside or invest a chosen amount, how might the future value change under different assumptions?
- Can I save my information, export a backup and restore it later?

## 3. V1 scope

### 3.1 Financial profile and settings

Capture only information needed for calculations and presentation:

- Optional display name or household label.
- Country/jurisdiction setting, initially India.
- Currency setting, default INR.
- Planning start date and optional age/date-of-birth input (age is optional in V1).
- Monthly or annual display preference.
- Inflation assumption used by simulations, editable by the user.
- Projection return assumptions, editable and clearly labelled as assumptions.

Do not require sensitive identity data, PAN, Aadhaar, bank credentials, account numbers or exact addresses.

### 3.2 Income and expenses

Allow manual entry of recurring monthly income and expenses.

Suggested income categories:
- Salary
- Business or freelance income
- Rental income
- Pension
- Interest and dividends
- Other income

Suggested expense categories:
- Housing
- Food and groceries
- Transport
- Utilities
- Education
- Healthcare
- Insurance
- Loan/EMI payments
- Family and personal
- Entertainment
- Other

Each entry should support amount, category, frequency, start date, optional end date, description and active/inactive state. V1 focuses on recurring monthly planning; full bank-statement transaction management is out of scope.

### 3.3 Assets and liabilities

Assets:
- Cash and bank balances (manual aggregate values only)
- Fixed deposits and recurring deposits
- Mutual funds
- Stocks and ETFs
- EPF/PPF/NPS and other retirement accounts
- Gold
- Real estate
- Other assets

Liabilities:
- Home loan
- Vehicle loan
- Personal loan
- Education loan
- Credit-card outstanding
- Other liabilities

For each record capture a user-defined name, category, current value or outstanding balance, valuation date, optional notes and optional recurring payment. Avoid requiring account identifiers.

For real estate, distinguish user-entered current estimated value from original purchase cost. For liabilities, distinguish outstanding principal from monthly EMI where provided.

### 3.4 Basic investment register

V1 is a manual register, not a live portfolio tracker. Each holding may capture:
- Name and asset category
- Invested amount / cost basis
- Current value
- Valuation date
- Optional units and average purchase price
- Optional notes

Show absolute gain/loss and simple percentage return only when cost and current value are valid and comparable. Clearly label this as a simple holding-level return, not XIRR or time-weighted performance. Do not fetch live market prices in V1.

### 3.5 Financial dashboard

Display:
- Total assets
- Total liabilities
- Net worth = assets minus liabilities
- Monthly income
- Monthly expenses
- Monthly surplus = income minus expenses
- Savings rate = monthly surplus divided by monthly income, when income is positive
- Asset-category breakdown
- Liability-category breakdown
- Investment holdings overview
- Last-updated dates and data-completeness indicators

Do not present a single opaque “financial health score” in V1. Any later score needs a documented methodology and user-facing explanation.

### 3.6 Future-value simulator

A simple, separate what-if workspace:
- Starting amount
- Optional recurring monthly contribution
- Duration in years
- Assumed annual return
- Compounding convention clearly stated
- Optional inflation assumption
- Scenario comparison (e.g. conservative / base / higher assumption) where the user edits the rates

Use monthly compounding with an explicitly documented rate conversion and end-of-month contribution convention. For a starting amount P, monthly contribution C, annual nominal rate r and n months, use monthly rate i = r/12 and:
- Future value of starting amount: P × (1+i)^n
- Future value of end-of-month contributions: C × (((1+i)^n - 1) / i), when i is non-zero
- When i = 0: P + C × n

The simulator must handle zero and negative assumed rates, zero contributions, invalid values and large durations safely. For negative rates, apply the same monthly recurrence rather than relying on an invalid or misleading shortcut. Inflation-adjusted value should be shown separately as purchasing-power illustration, using the user-selected inflation assumption.

The simulator must not silently add a hypothetical scenario to actual assets or net worth. Clearly separate **recorded financial position** from **hypothetical projection**.

## 4. Information architecture and navigation

Add a new Personal Finance Planner tile to the existing tool hub. Open a focused workspace view using the existing hash-based tool navigation pattern.

Suggested internal navigation:
1. Overview
2. Income & Expenses
3. Assets & Liabilities
4. Investments
5. What-if Simulator
6. Data & Settings

For the first usable release, modules may be tabs or stacked sections within one focused workspace. Do not overload the homepage with all finance fields.

## 5. Data model

Use a versioned, portable JSON document. Suggested top-level structure:

```json
{
  "schemaVersion": 1,
  "app": "Everyday Utility Studio Personal Finance Planner",
  "profile": {
    "country": "IN",
    "currency": "INR",
    "locale": "en-IN",
    "displayName": "",
    "inflationAssumptionAnnual": 0.05
  },
  "incomeItems": [],
  "expenseItems": [],
  "assets": [],
  "liabilities": [],
  "investmentHoldings": [],
  "scenarios": [],
  "metadata": {
    "createdAt": "",
    "updatedAt": ""
  }
}
```

Entity IDs should be generated locally and remain stable when editing. Store money as integer minor units (paise for INR) wherever practical to avoid floating-point currency drift. Convert to formatted display values only at the UI boundary. Validate safe integer ranges and reject malformed or unreasonable imported values.

Use ISO 8601 date strings for dates and timestamps. Store frequencies as explicit enumerations (monthly, quarterly, half-yearly, yearly, one-time). Store currency codes per profile and, if multi-currency assets are later supported, per record. Do not assume every amount is INR in the core model.

The schema should be extended through additive, versioned migrations. Unknown future fields should not be silently discarded during import/export where possible.

## 6. Browser-local persistence and backup

- Persist the user's finance document locally in the browser (localStorage is acceptable for the initial small dataset; consider IndexedDB if the data model or history grows).
- No financial data should be transmitted to the website host, analytics, third-party APIs or error-reporting services.
- Provide explicit **Export backup** and **Restore backup** actions.
- Export a JSON backup containing schema version and metadata.
- Validate imported JSON before replacing current data.
- Show a preview of the imported profile and record counts before restore.
- Prefer an explicit confirmation and offer to export the current data before replacing it.
- Handle corrupt, unsupported-version and oversized files with clear errors.
- Explain that browser data may be lost if site data is cleared or a different browser/device is used; exported backups are the user's responsibility.
- No cloud sync, login, shared household account, bank connection or server-side persistence in V1.

## 7. Calculation and data-integrity rules

- Use a single calculation module as the source of truth for dashboard totals.
- Keep input parsing, calculation, formatting and rendering separate.
- Do not treat missing values as zero unless the field's semantics explicitly require it.
- Prevent negative asset values and negative outstanding balances unless a later explicit use case supports them.
- Allow negative monthly surplus; it is a valid result and must not be hidden.
- Do not double-count an investment both as an asset and again in the investment register. Define one canonical source for dashboard asset totals: investment holdings are included in assets, or the UI explicitly links the holding to an asset record. The implementation must enforce one approach.
- Loan outstanding balance contributes to liabilities; EMI is an expense/cash-flow item and must not be added again to liabilities.
- Show valuation dates and warn when user-entered valuations may be stale.
- Round currency values consistently at display boundaries; retain adequate precision for internal calculations.
- Keep actual records, planned recurring cash flow and hypothetical scenarios visibly distinct.

## 8. India-first and international-ready boundaries

Keep jurisdiction-specific rules in separate configuration modules:
- Country code
- Currency code and minor-unit precision
- Locale and number/date formatting
- Country-specific account/product categories
- Tax terminology and rules (future phase only)

India V1 may include common categories such as EPF, PPF and NPS as user-labelled asset types, but must not calculate tax benefits, eligibility or contribution limits in the first release. Do not hardcode India-specific tax rules into the generic calculation engine.

International expansion should be achieved by adding country configuration and translated category labels, not by rewriting the financial record schema.

## 9. Privacy, safety and product disclaimers

Display a clear notice that:
- The tool is an educational and organizational planning utility, not a bank, broker, tax service, investment adviser or portfolio manager.
- User-entered values may be incomplete or inaccurate.
- Projections are mathematical scenarios based on assumptions, not forecasts or guaranteed returns.
- Investment values can fall; historical returns do not guarantee future results.
- Tax, regulatory and product rules vary by country and may change.
- Users should verify consequential decisions with authoritative sources or appropriately qualified professionals.

Do not provide individualized buy/sell recommendations, product rankings, promised returns or suitability determinations. No trading, transactions, custody, payment initiation or financial product distribution.

## 10. Accessibility and UX

- Mobile-first responsive layout; test narrow widths and keyboard navigation.
- Plain language and short descriptions; explain terms such as net worth, asset, liability and inflation.
- Use accessible labels, focus states, semantic headings and status announcements.
- Provide empty states with sample-format hints, not prefilled fictitious personal data.
- Use clear add/edit/delete flows and confirmation for destructive actions.
- Format INR with Indian digit grouping (e.g. ₹12,34,567) while preserving locale configurability.
- Avoid charts as the only way to communicate a result; include readable totals and labels.

## 11. Testing and release gates

### Unit tests
- Net worth and asset/liability aggregation
- Monthly and annual frequency normalization
- Monthly surplus and savings rate, including zero income and negative surplus
- Currency minor-unit arithmetic and rounding
- Investment gain/loss and percentage-return edge cases
- Future-value formula for zero, positive and negative rates
- Inflation-adjusted projection
- Date and frequency boundaries
- Import schema validation, version rejection and migration

### Browser tests
- First-use empty state and onboarding
- Add, edit and delete income/expense entries
- Add assets and liabilities
- Investment holding totals and no double-counting
- Dashboard updates after every change
- Simulator changes without mutating actual financial records
- Export and restore round-trip
- Invalid and corrupted backup handling
- Reload persistence
- Desktop and mobile viewport layouts
- Keyboard and basic accessibility checks
- Verify no financial payload is sent over the network

### Release gates
- All existing utility tests continue to pass.
- New finance calculation tests pass.
- No console errors or horizontal overflow at supported viewport sizes.
- Export/restore round-trip is verified.
- Financial totals reconcile with hand-calculated test fixtures.
- Privacy/network test confirms user financial data is not transmitted.
- Disclaimers and scenario assumptions are visible at relevant decision points.

## 12. Phased delivery

### Phase 0 — Blueprint and architecture review
- Confirm this document and the shared financial model.
- Inspect existing navigation, CSS conventions and test setup.
- Agree on the V1 screen flow and calculation contracts.

### Phase 1 — Financial foundation
- Add finance workspace and navigation tile.
- Implement versioned data model and local persistence.
- Implement profile/settings and dashboard shell.
- Add export/restore foundation.

### Phase 2 — Income, expenses, assets and liabilities
- CRUD forms with validation.
- Monthly cash-flow normalization.
- Net worth and dashboard aggregation.
- Empty states and sample guidance.

### Phase 3 — Investment register and simulator
- Manual investment holdings.
- Simple gain/loss calculations.
- Future-value scenarios with transparent assumptions.
- Keep hypothetical results separate from actual records.

### Phase 4 — QA and release
- Unit and Playwright coverage.
- Desktop and mobile verification.
- Privacy/network inspection.
- Documentation and release notes.

### Later advanced roadmap (not V1)
- Investment transactions, XIRR and performance analytics
- Portfolio allocation and concentration analysis
- Goals and retirement planning
- Tax planning by jurisdiction
- Inflation-aware household budgets
- Loan amortization and prepayment scenarios
- CSV import/export for transactions
- Optional secure account and cross-device sync, only after explicit approval and a privacy/security design
- Market-data integrations, only after source, licensing, accuracy and cost review

## 13. Definition of V1 done

V1 is complete only when a user can create a local financial profile, enter income/expenses/assets/liabilities and investment holdings, see reconciled dashboard totals, run a separate what-if projection, reload without losing data, export a backup, restore it safely, and use the entire experience on desktop and mobile without layout or calculation defects.

The release must remain free-first, browser-local and non-advisory.
