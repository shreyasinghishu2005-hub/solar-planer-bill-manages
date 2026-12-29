# Solar Engineering Calculator & Configurable Subsidy Guidelines

## 1. Solar System Sizing Formulas (Baseline Defaults)

All automated outputs are stored as **calculated baselines** alongside **manual engineering adjustment overrides** so engineers never treat heuristic sizing as a rigid final electrical design.

### Inputs
- `monthlyUnitsKwh`: Monthly electricity consumption (kWh / units)
- `monthlyBillInr`: Average monthly electricity bill
- `availableRoofAreaSqFt`: Usable unshaded roof area (`sq ft`, or converted from `m²` via `× 10.7639`)
- `roofDirection`: `NORTH` | `SOUTH` | `EAST` | `WEST`
- `roofType`: `RCC` | `METAL` | `GROUND_MOUNTED`
- `connectionType`: `SINGLE_PHASE` | `THREE_PHASE`
- `systemType`: `ON_GRID` | `OFF_GRID` | `HYBRID`
- `panelWattageWp`: Default `545 Wp` (Mono-PERC / TOPCon configurable)
- `shadowFactor`: `0.00` to `0.50` derating (default `0.05`)

### Calculations
1. **Orientation Derating Factor**:
   - `SOUTH`: `1.00` (optimal northern hemisphere baseline)
   - `EAST` / `WEST`: `0.90`
   - `NORTH`: `0.78`
2. **Base Generation Yield**: `120 kWh / kW / month` (approx. `4.0 kWh/kW/day` after standard system losses) adjusted by `(orientationFactor × (1 - shadowFactor))`.
3. **Recommended Capacity (kW)**:
   - Target kW = `monthlyUnitsKwh / effectiveMonthlyYieldPerKw`
   - Constrained by roof capacity if area is tight: `maxRoofKw = availableRoofAreaSqFt / areaPerKwSqFt` (`90 sq ft/kW` for RCC, `80 sq ft/kW` for Metal, `100 sq ft/kW` for Ground-Mounted).
   - Single-phase connection advisory note if capacity exceeds `5–7 kW` (suggests `THREE_PHASE` upgrade depending on DISCOM rules).
4. **Panel Count**: `ceil((recommendedKw * 1000) / panelWattageWp)`
5. **Installed DC Capacity (kW)**: `(panelCount * panelWattageWp) / 1000`
6. **Inverter Capacity (kVA / kW)**: Matched to system type and DC/AC ratio (`~1.0–1.15`, rounded to standard inverter sizes: `1, 2, 3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 50, 100 kW`).
7. **Battery Requirement (kWh)**:
   - `ON_GRID`: `0 kWh`
   - `HYBRID`: `round(dailyLoadKwh * 0.6 * backupDays, 1)` (default ~4–6 hrs backup)
   - `OFF_GRID`: `round(dailyLoadKwh * 1.25 / 0.80, 1)` (accounts for 80% Depth of Discharge)
8. **Estimated Monthly & Annual Generation (kWh)**: `installedDcKw * effectiveMonthlyYieldPerKw` (`× 12` annual).
9. **Estimated Savings, Payback & CO₂**:
   - Effective tariff = `monthlyBillInr / monthlyUnitsKwh` (fallback `₹8.00/kWh`)
   - Annual savings = `min(annualGenerationKwh * tariff, monthlyBillInr * 12)`
   - Simple payback (years) = `netEstimatedCost / annualSavings`
   - Annual CO₂ offset (tons) = `(annualGenerationKwh * 0.82) / 1000`

---

## 2. Configurable Government Subsidy Rules (e.g., PM Surya Ghar)

Subsidy parameters are **database-driven (`SubsidyScheme`)**, never hardcoded permanently, so admins can update slabs and eligibility rules to match current official government/DISCOM circulars:

- **Default Seeded Scheme (`PM-SURYA-GHAR-RESIDENTIAL`)**:
  - Eligible Consumer Type: `RESIDENTIAL`
  - Eligible System Type: `ON_GRID` (DCR modules)
  - Configurable Slab Formula:
    - Up to `2 kW`: `₹30,000 / kW`
    - Additional capacity `> 2 kW` up to `3 kW`: `₹18,000 / kW`
    - Capacity `> 3 kW`: capped at `₹78,000` total central financial assistance
  - Notice stored in system UI & API: *"Subsidy eligibility and slab amounts are configurable estimates and must be verified against current official MNRE/DISCOM portal rules before disbursement."*

---

## 3. Local Runtime & Simulated External Integrations

To ensure the entire ERP + CRM runs reliably on **localhost** without external API keys or paid SaaS accounts:
- **Database**: Local SQLite via Prisma (`file:./solar_planner.db`), structurally aligned with PostgreSQL models for seamless production migration.
- **File Storage**: Local filesystem (`backend/storage/documents/`) serving authenticated file downloads.
- **External Integrations (Local Adapter Layer)**:
  - **WhatsApp / Email / SMS**: Logged into `CommunicationLog` + `Notification` with delivery simulation metadata.
  - **Payment Gateway**: Local transaction reference generator & receipt trigger.
  - **Inverter Live Monitoring**: Built-in telemetry simulator + standardized webhook ingestion endpoint (`POST /api/monitoring/ingest`) ready for Growatt / GoodWe / Sungrow / Fronius / Solis adapters.
