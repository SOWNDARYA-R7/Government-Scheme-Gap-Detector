# Government Scheme Gap Detector — Eligibility Screener

> *"Technology should not only detect fraud—it should also ensure that no deserving citizen is left behind."*

**Eligibility Screener** is a full-stack welfare screening and officer decision-support platform designed to:
1. Perform **preliminary rule-based pension eligibility screening** for **IGNOAPS** and **Tamil Nadu Old Age Pension Scheme (TN OAP)**;
2. Separately capture **actual pension receipt status** (`receiving`, `not_receiving`, `unknown`) and **administrative application history**;
3. Identify **Eligible but Not Receiving Pension** citizens (potential scheme gaps);
4. Run the existing **LASI-trained ML Administrative Barrier Risk Prediction** model and **SHAP Linear Explanation** service; and
5. Enable authorised government officers to verify details, record remarks and next steps, maintain an audit trail, and send persistent portal guidance to citizens.

---

## Core Separation of Concepts

The platform strictly separates three distinct dimensions and never conflates them:

1. **Rule-Based Government Scheme Eligibility** (`eligible`, `not_eligible`, `more_information_required`, `manual_verification_required`) — Preliminary rule check based on official scheme guidelines.
2. **Pension Receipt Status** (`receiving`, `not_receiving`, `unknown`) — Directly reported by the citizen/applicant or verified records (never inferred from ML).
3. **Administrative Barrier Risk Prediction (ML + SHAP)** — Statistical prediction from LASI Wave 1 survey patterns estimating whether a senior citizen's profile resembles administrative-barrier non-recipient cases (`Administrative Barrier` vs `Pension Received`).

---

## Official Scheme Rules Implemented

- **IGNOAPS (Ministry of Rural Development — NSAP Guidelines):**
  - Age `>= 60` years
  - Below Poverty Line (`isBpl === true`)
  - Destitute / little or no regular means of subsistence (`isDestitute === true`)
- **Tamil Nadu Old Age Pension Scheme (TN OAP — Revenue & Social Welfare Guidelines):**
  - Age `>= 60` years
  - Permanent Tamil Nadu residency (`state === "Tamil Nadu"`)
  - Destitute status (`isDestitute === true`)
  - No capable adult legal relative (18+) supporting the applicant (`hasSupportingAdultRelative === false`)
  - BPL status and fixed assets within prescribed state threshold (`isBpl === true` and `ownsAssetsAboveLimit === false`)

*MPCE does not automatically establish BPL status, and living alone does not automatically establish destitution. All outcomes are preliminary only and require official government verification.*

---

## Existing LASI ML Model & SHAP Scope

- **Model:** Logistic Regression (`ml-service/models/government_scheme_gap_logistic_model.joblib`) trained on 633 Tamil Nadu scheme-aware seniors aged 60+ from LASI Wave 1 (420 reporting administrative-barrier non-receipt = class 1; 213 pension recipients = class 0).
- **Features (6):** Age (`dm005`), Monthly Per-Capita Consumption Expenditure (`mpce_amount`), Living Arrangements (`living_arrangements`), Residence (`residence`: Rural/Urban), Lifetime Work >= 3 months (`we001`), and Current Work (`we004`).
- **SHAP Explanation:** `shap.LinearExplainer` computes feature contributions toward or away from the `Administrative Barrier` class relative to a representative background dataset. SHAP values reflect **model feature contributions**, not causal proof or unmodeled administrative causes (such as missing documents or office visits, which are collected separately).

---

## Running the Project (Windows PowerShell)

1. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017`.
2. **Start the FastAPI ML Service (port 8000):**
   ```powershell
   cd ml-service
   ..\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
   ```
3. **Provision an Officer Account (first time):**
   ```powershell
   cd backend
   node scripts/provisionOfficer.js --username officer01 --password "YourStrongPassword!" --fullName "Verification Officer" --district "Chennai"
   ```
4. **Start the Express Backend (port 5000):**
   ```powershell
   cd backend
   npm start
   ```
5. **Start the React Frontend (port 5173):**
   ```powershell
   cd frontend
   npm run dev -- --host 127.0.0.1 --port 5173
   ```

See [backend/README.md](backend/README.md) for API documentation and `.env` configuration.
