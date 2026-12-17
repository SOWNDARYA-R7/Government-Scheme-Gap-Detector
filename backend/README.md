# Government Scheme Gap Detector — Backend (`Eligibility Screener`)

Express.js + MongoDB REST API supporting separate rule-based scheme eligibility (**IGNOAPS** and **Tamil Nadu OAP**), citizen-reported **pension receipt status**, **eligible-but-not-receiving** gap detection, separate **administrative information** collection, **LASI ML administrative-barrier prediction + SHAP snapshots**, secure **HttpOnly cookie JWT authentication**, officer verification with audit trails, and persistent citizen notifications.

---

## 1. Architecture

```text
backend/
├── config/db.js                   # MongoDB connection
├── controllers/
│   ├── authController.js          # Citizen OTP + Officer bcrypt login + /me + logout
│   ├── citizenController.js       # Citizen registration, Aadhaar rejection, admin info, masked views
│   ├── eligibilityController.js   # Separate IGNOAPS & TN_OAP rule assessment endpoints
│   ├── mlController.js            # FastAPI ML/SHAP proxy + snapshot persistence
│   ├── notificationController.js  # Citizen-scoped portal notifications
│   └── recommendationController.js# Gap classification, officer filters/KPIs, verification & audit trail
├── middleware/
│   ├── authMiddleware.js          # JWT (HttpOnly cookie or Bearer) + role authorization (401/403)
│   └── errorMiddleware.js         # Centralized JSON error + 404 handlers
├── models/
│   ├── Citizen.js                 # Screened individual, pensionReceiptStatus, administrativeInfo
│   ├── CitizenAccount.js          # Authenticated citizen mobile account (separate from screened individual)
│   ├── Notification.js            # Persistent citizen guidance notifications
│   ├── Officer.js                 # Administratively provisioned officers (bcrypt passwordHash)
│   ├── OtpToken.js                # Hashed, salt-bound, TTL-indexed OTP tokens
│   ├── Recommendation.js          # Eligibility summary, gapStatus, auditTrail, ML & SHAP snapshots
│   └── Scheme.js                  # Scheme metadata
├── routes/                        # Route definitions with auth & RBAC middleware
├── scripts/
│   ├── provisionOfficer.js        # CLI script to create/update officer accounts securely
│   └── seed.js                    # Sample citizen/scheme seed script
├── services/
│   ├── eligibilityService.js      # Separate IGNOAPS & TN OAP rule engine + computeGapStatus
│   ├── emailService.js            # Nodemailer Gmail SMTP OTP delivery service
│   ├── mlService.js               # FastAPI client with request timeout protection
│   └── notificationService.js     # Tailored guidance notification builder
└── server.js                      # Express app entry point
```

---

## 2. Official Eligibility Rules & Gap Identification

- **IGNOAPS (`IGNOAPS`):** Minimum age `60+`, Below Poverty Line (`isBpl`), and destitute / no regular means of subsistence (`isDestitute`).
- **Tamil Nadu OAP (`TN_OAP`):** Minimum age `60+`, permanent Tamil Nadu residency (`state`), destitute status (`isDestitute`), no capable adult legal relative supporting the applicant (`hasSupportingAdultRelative === false`), and BPL / state fixed-asset compliance (`isBpl === true && ownsAssetsAboveLimit === false`).
- **Outputs:** `eligible`, `not_eligible`, `more_information_required`, `manual_verification_required`.
- **Gap Classification (`gapStatus`):** Combines rule-based eligibility with reported `pensionReceiptStatus` (`receiving`, `not_receiving`, `unknown`) to identify `eligible_not_receiving`, `eligible_receiving`, `eligible_pension_unknown`, `not_eligible`, and `eligibility_incomplete`.

---

## 3. API Endpoints

### Public / Health
- `GET /` — API status
- `GET /api/health` — Backend health check

### Authentication (`/api/auth`)
- `POST /api/auth/citizen/request-otp` — Body: `{ email }`. Validates email address, enforces 60s resend cooldown and per-IP rate limiting, stores a salted HMAC-SHA256 hash of a 6-digit CSPRNG OTP (5-minute TTL, max 5 attempts), and sends the verification email via Nodemailer Gmail SMTP (returns HTTP `503` if `EMAIL_USER` / `EMAIL_APP_PASSWORD` are not configured—never fakes OTP delivery).
- `POST /api/auth/citizen/verify-otp` — Body: `{ email, otp }`. Verifies OTP hash with timing-safe comparison, enforces attempt limits & expiry, invalidates the OTP, upserts `CitizenAccount`, and issues an `HttpOnly` JWT cookie.
- `POST /api/auth/officer/login` — Authenticates provisioned officer via `bcryptjs`; issues `HttpOnly` JWT cookie.
- `GET /api/auth/me` — Auth required; returns current user profile.
- `POST /api/auth/logout` — Clears session cookie.

### Citizens (`/api/citizens`)
- `POST /api/citizens` — `citizen` role; rejects Aadhaar fields (HTTP `400`); stores personal, scheme-criteria, ML-survey, `pensionReceiptStatus`, and `administrativeInfo` fields under `submittedBy`.
- `GET /api/citizens` — Auth required; returns only owned citizens for `citizen` role, or all citizens with masked mobile numbers for `officer`/`admin`.

### Rule-Based Eligibility (`/api/eligibility`)
- `POST /api/eligibility/analyze` — Auth required; evaluates rule-based scheme eligibility (`IGNOAPS` or `TN_OAP`).
- `POST /api/eligibility/assess` — Auth required; assesses a `citizenId` (enforcing ownership) or input payload and returns full rule summary + gap classification.
- `GET /api/eligibility/:citizenId` — Auth required; returns both `IGNOAPS` and `TN_OAP` rule assessments, `pensionReceiptStatus`, and `administrativeInfo` for the citizen (HTTP `403` for non-owners).

### Recommendations & Verification (`/api/recommendations`)
- `POST /api/recommendations/analyze/:citizenId` — `citizen` (owner) or `officer`/`admin`; evaluates selected scheme, saves `Recommendation` with `gapStatus` & `eligibilitySummary`, initializes `auditTrail`, and creates a `"submitted"` notification.
- `GET /api/recommendations` — Auth required; server-filtered to `submittedBy` for citizens. For officers/admins, returns dashboard `summary` counts (`eligibleNotReceiving`, `eligible`, `eligibleReceiving`, `notEligible`, `moreInfoOrIncomplete`, `potentialBarrierCases`, `pendingVerification`) and supports query filters (`status`, `eligibilityStatus`, `pensionReceiptStatus`, `gapStatus`, `district`, `barrierCategory`, `search`).
- `GET /api/recommendations/:id` — Auth required; owner or `officer`/`admin`.
- `PUT /api/recommendations/:id/verify` — `officer`/`admin` only; Body: `{ verificationStatus: "verified" | "rejected" | "additional_info_required" | "referred_to_office", remarks, recommendedNextSteps }`. Updates status, stores officer ID/name/timestamp, records `previousStatus -> status` in `auditTrail`, and creates a tailored persistent `Notification`.

### Notifications (`/api/notifications`)
- `GET /api/notifications` — `citizen` role; returns persistent portal notifications for the authenticated citizen.
- `PATCH /api/notifications/:id/read` — `citizen` role; marks an owned notification as read.

### ML & SHAP Integration (`/api/ml`)
- `POST /api/ml/predict` — Auth required; proxies to FastAPI `/api/predict` (Administrative Barrier Risk Prediction) and optionally persists `mlPrediction` on `recommendationId`.
- `POST /api/ml/explain` — Auth required; proxies to FastAPI `/api/explain` (SHAP Linear Explanation) and optionally persists `shapExplanation` on `recommendationId`.

---

## 4. Environment Variables (`backend/.env`) & Gmail App Password Setup

See [`.env.example`](.env.example):
- `PORT`, `NODE_ENV`, `FRONTEND_ORIGIN`
- `MONGODB_URI`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `ML_API_URL`, `ML_TIMEOUT_MS`
- `EMAIL_USER` — Your Gmail address (e.g. `portal.sender@gmail.com`)
- `EMAIL_APP_PASSWORD` — 16-character Gmail App Password (NOT your regular Gmail password)
- `EMAIL_FROM` — Sender display name and email (e.g. `Eligibility Screener <portal.sender@gmail.com>`)

### How to Create a Gmail App Password
1. Sign in to the Google Account that will send OTP emails.
2. Enable **2-Step Verification** in **Google Account → Security**.
3. Open **Google Account → Security → App passwords** (or search for "App passwords").
4. Choose an app name (e.g., `Eligibility Screener`), generate the 16-character password, and paste it into `EMAIL_APP_PASSWORD` in `backend/.env` (never commit `.env` to Git).

---

## 5. PowerShell Commands to Run

```powershell
# 1. Provision an officer account
cd backend
node scripts/provisionOfficer.js --username officer01 --password "YourStrongPassword!" --fullName "Officer Name" --district "Chennai"

# 2. Start Express backend
npm start
```
