# Financial Domain

This document specifies every financial calculation RiskMesh performs. The finance engine implements these formulas
exactly, and every result it returns references the formula IDs below. Changing a formula requires updating this
document and its tests in the same pull request.

> RiskMesh provides educational risk analytics. It is not investment, accounting, tax or hedging advice. ECB euro
> reference rates are published for information purposes only.

## 1. Scope

| In scope (MVP) | Out of scope |
| --- | --- |
| Transaction and balance-sheet FX exposure of a euro-based SME | Economic or competitive FX exposure |
| Sensitivity of interest cost to benchmark rate changes | Mark-to-market of fixed-rate debt, duration, convexity |
| Deterministic scenario stress tests | Forecasts, probabilistic simulations, Monte Carlo |
| Historical volatility as context (P1) | Value at Risk as a decision metric, hedge accounting, tax effects |

## 2. Conventions

| Topic | Convention |
| --- | --- |
| Base currency | EUR. |
| FX quote | ECB convention: **S = units of foreign currency per 1 EUR** (for example, USD 1.10 means 1 EUR = 1.10 USD). |
| FX shock | **x** = relative change in S. x > 0 means the euro **appreciates** (the foreign currency weakens). |
| Position sign | Positive = long foreign currency (an asset or receivable). Negative = short (a liability or payable). |
| Rates | Stored as decimals (0.02 = 2%). Shown in % or basis points (1 bp = 0.0001). |
| Rate shock | **Δr** in decimal. It applies in parallel to the benchmark of every floating instrument. |
| Horizon | 12 months from the analysis date. Interest is computed on an annual basis, without day-count conventions. |
| Precision | IEEE-754 double precision internally. Rounding to 2 decimals (money) or 2 decimals (ratios) **only at presentation**. Totals use unrounded values. |
| Determinism | Results depend only on explicit inputs (company data, market data with dates, scenario). No clock reads, no randomness. |

## 3. Data sources

All series come from the ECB Data Portal API (`https://data-api.ecb.europa.eu/service/data/{flow}/{key}`). Every
series key below returned data with `Access-Control-Allow-Origin: *` on 2026-12-11.

| Use | Dataset | Series key | Frequency | Status |
| --- | --- | --- | --- | --- |
| FX reference rates | EXR | `D.{CUR}.EUR.SP00.A` (for example `D.USD.EUR.SP00.A`) | Daily, TARGET business days | Proposed primary |
| €STR (euro short-term rate) | EST | `B.EU000A2X2A25.WT` | Daily | Proposed primary |
| ECB deposit facility rate | FM | `D.U2.EUR.4F.KR.DFR.LEV` | On change | Proposed primary |
| ECB main refinancing rate | FM | `B.U2.EUR.4F.KR.MRR_FR.LEV` | On change | Proposed context |
| AAA euro area yield curve, spot rate | YC | `B.U2.EUR.4F.G_N_A.SV_C_YM.SR_{tenor}` (for example `SR_1Y`) | Daily | Proposed context |
| Euribor 3-month, monthly average | FM | `M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA` | Monthly | **Open:** labelled "provided by Refinitiv". Redistribution terms unverified ([HACKATHON.md O-06](HACKATHON.md#9-discrepancies-and-open-questions)). |

Rules for data:

- Every displayed value shows its source, series key, observation date and whether it is **live** or from the
  **snapshot**.
- MVP currencies: USD, GBP, CHF, JPY, CNY (Proposed). Any EXR currency can be added through configuration.
- A floating instrument's benchmark is entered by the user as a number, with the latest €STR or deposit facility rate
  offered as a reference value. The engine never silently substitutes one benchmark for another.

## 4. Company data model

| Field | Type | Unit | Notes |
| --- | --- | --- | --- |
| `name` | text | none | Display only. Never sent to peer sites. |
| `revenueAnnual` | number ≥ 0 | EUR | Context. |
| `ebitAnnual` | number | EUR | Can be negative. |
| `fxPositions[]` | `{currency, receivables, payables, cash, debt, hedgedNotional?}` | Foreign currency units | All amounts ≥ 0. Sign is applied by formula. `hedgedNotional` is signed (P1). |
| `loans[]` | `{label, notional, type: fixed or floating, fixedRate?, benchmarkRate?, spread?}` | EUR, decimals | Floating rate = benchmark + spread. |

Input bounds are enforced by the engine and mirrored in the JSON Schemas of site actions (see
[SECURITY.md](SECURITY.md#5-input-validation)).

## 5. FX exposure

| ID | Name | Formula |
| --- | --- | --- |
| F-FX-01 | Net open position (currency c) | NOP_c = receivables_c + cash_c − payables_c − debt_c |
| F-FX-02 | EUR equivalent | V_c = NOP_c / S_c |
| F-FX-03 | Shock P&L | ΔV_c(x) = NOP_c / (S_c · (1 + x)) − NOP_c / S_c = V_c · (1 / (1 + x) − 1) |
| F-FX-04 | Portfolio shock P&L | ΔV(x⃗) = Σ_c ΔV_c(x_c) |
| F-FX-05 | Hedged position (P1) | NOP*_c = NOP_c + hedgedNotional_c. A forward sale of currency c has a negative `hedgedNotional_c`. |
| F-FX-06 | Historical volatility (P1) | σ_annual = stdev(ln(S_t / S_{t−1})) · √252 over a stated window of daily ECB observations. Sample standard deviation (n − 1). |

Interpretation: ΔV is the revaluation gain or loss on **today's** open positions if the shock happened immediately. It
is not a forecast of future cash flows.

## 6. Interest rate exposure

| ID | Name | Formula |
| --- | --- | --- |
| F-IR-01 | Floating loan annual interest | I_float,i = N_i · (b_i + s_i) |
| F-IR-02 | Fixed loan annual interest | I_fixed,j = N_j · r_j |
| F-IR-03 | Total annual interest | I = Σ I_float + Σ I_fixed |
| F-IR-04 | Interest change for a parallel shock | ΔI(Δr) = Σ_i N_i · Δr (floating loans only) |
| F-IR-05 | Sensitivity per 100 bp | ΔI(0.01) |
| F-IR-06 | Interest coverage ratio | ICR = EBIT / I. Undefined when I = 0, shown as "not applicable". |

## 7. Stress testing

| ID | Name | Formula |
| --- | --- | --- |
| F-ST-01 | Baseline pre-tax result | P₀ = EBIT − I |
| F-ST-02 | Stressed pre-tax result | P₁ = EBIT − I(Δr) + ΔV(x⃗), where I(Δr) = I + ΔI(Δr) |
| F-ST-03 | Stressed ICR | ICR₁ = EBIT / I(Δr) |

**Preset scenarios (Proposed):**

| ID | Name | FX shock x (all currencies) | Δr |
| --- | --- | --- | --- |
| SC-01 | Euro strengthens 10% | +10% | 0 bp |
| SC-02 | Euro weakens 10% | −10% | 0 bp |
| SC-03 | Rates +200 bp | 0% | +200 bp |
| SC-04 | Combined: euro +10%, rates +200 bp | +10% | +200 bp |

**Custom scenario bounds (Proposed):** x per currency in [−30%, +30%], Δr in [−300 bp, +500 bp]. Per-currency shocks
override the global shock.

## 8. Worked example: demo company

All figures are **illustrative**. The rates below are fixed example values, not live ECB data. Totals are computed on
unrounded values. These numbers become golden test vectors (see [TESTING.md](TESTING.md#3-unit-tests)).

Demo company: *Solera Components S.L.*, a fictional Spanish manufacturer of precision parts. Any resemblance to a real
company is unintended.

| Input | Value |
| --- | --- |
| EBIT | EUR 1,200,000 |
| USD | receivables 1,500,000, payables 400,000 |
| GBP | receivables 300,000 |
| CNY | payables 4,000,000 |
| Floating loan | EUR 3,000,000, benchmark 2.00% + spread 2.00% |
| Fixed loan | EUR 1,000,000 at 4.00% |
| Example rates | USD 1.10, GBP 0.85, CNY 7.80 per EUR |

**FX exposure (F-FX-01 to F-FX-04), scenario SC-01 (x = +10%):**

| Currency | NOP | V (EUR) | ΔV at +10% (EUR) |
| --- | --- | --- | --- |
| USD | +1,100,000 | 1,000,000.00 | −90,909.09 |
| GBP | +300,000 | 352,941.18 | −32,085.56 |
| CNY | −4,000,000 | −512,820.51 | +46,620.05 |
| **Total** | | | **−76,374.61** |

Check for a single currency: CNY with x = −10% gives ΔV = −512,820.51 · (1/0.9 − 1) = −56,980.06 EUR. A weaker euro
makes the CNY payable more expensive.

**Interest (F-IR-01 to F-IR-06):**

| Metric | Baseline | Δr = +200 bp |
| --- | --- | --- |
| Floating interest | 120,000 | 180,000 |
| Fixed interest | 40,000 | 40,000 |
| Total interest I | 160,000 | 220,000 |
| ICR | 7.50x | 5.45x |

**Combined stress SC-04 (F-ST-01 to F-ST-03):**

| Metric | Value (EUR) |
| --- | --- |
| P₀ = 1,200,000 − 160,000 | 1,040,000.00 |
| P₁ = 1,200,000 − 220,000 − 76,374.61 | 903,625.39 |
| Impact | −136,374.61 (−13.11%) |

## 9. Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Shocks are instantaneous and parallel. No path dependency. |
| A-02 | Floating loans reprice immediately and fully for the whole horizon. No reset lags, caps or floors. |
| A-03 | Benchmark plus shock may go negative. No contractual floor unless one is entered (floors are P2). |
| A-04 | Open positions are constant over the horizon. No new trades, no settlements. |
| A-05 | EBIT is unaffected by FX and rate shocks. FX effects enter as revaluation of open positions only. |
| A-06 | No taxes, no hedge accounting, no transaction costs or bid-ask spreads. |
| A-07 | ECB reference rates stand in for the rates a company would actually trade at. |
| A-08 | Historical volatility (P1) describes the past and does not predict the future. |

## 10. Limitations

- Correlations between currencies and between FX and rates are ignored. Users set each shock explicitly.
- Revenue translation of future foreign-currency sales is not modelled in the MVP.
- Results are only as accurate as the company data entered.
- ECB reference rates are published once per TARGET business day, around 16:00 CET. Intraday moves are invisible.
- The model is a teaching and planning aid, not a regulatory or accounting measure.
