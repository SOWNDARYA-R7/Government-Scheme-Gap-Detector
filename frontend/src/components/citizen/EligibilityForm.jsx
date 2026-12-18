import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ShieldAlert, Send } from "lucide-react";
import {
  registerCitizen,
  analyzeAndSaveRecommendation,
  predictAdministrativeBarrier,
  explainAdministrativeBarrier
} from "../../services/api";
import { useAuth } from "../../context/useAuth";

const RELATIONSHIP_OPTIONS = [
  { value: "self", title: "Myself", desc: "Checking for my own eligibility" },
  { value: "grandmother", title: "My Grandmother", desc: "Submitting for grandmother" },
  { value: "grandfather", title: "My Grandfather", desc: "Submitting for grandfather" },
  { value: "family_member", title: "Family Member", desc: "On behalf of an elderly relative" }
];

const ADMIN_OPTIONS = [
  { value: "unknown", label: "Unknown / Not sure" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "not_applicable", label: "Not applicable" }
];

function computeAgeFromDob(dobString) {
  if (!dobString) return "";
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? String(age) : "";
}

export default function EligibilityForm() {
  const navigate = useNavigate();
  const {
    registerOwnedApplication,
    saveMlSnapshot,
    saveShapSnapshot,
    saveApplicationMeta
  } = useAuth();

  const [preferredScheme, setPreferredScheme] = useState("IGNOAPS");
  const [relationship, setRelationship] = useState("self");
  const [helperName, setHelperName] = useState("");

  const [fullName, setFullName] = useState("");
  const [ageMode, setAgeMode] = useState("age");
  const [age, setAge] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [address, setAddress] = useState("");
  const [state, setState] = useState("Tamil Nadu");
  const [district, setDistrict] = useState("");

  const [residence, setResidence] = useState("");
  const [livingArrangements, setLivingArrangements] = useState("");
  const [occupation, setOccupation] = useState("");
  const [we001, setWe001] = useState("");
  const [we004, setWe004] = useState("");
  const [annualIncome, setAnnualIncome] = useState("");
  const [mpceAmount, setMpceAmount] = useState("");

  const [isDestitute, setIsDestitute] = useState("");
  const [isBpl, setIsBpl] = useState("");
  const [hasSupportingAdultRelative, setHasSupportingAdultRelative] = useState("");
  const [ownsAssetsAboveLimit, setOwnsAssetsAboveLimit] = useState("");

  const [pensionReceiptStatus, setPensionReceiptStatus] = useState("");

  // Separate Administrative Information (not used as LASI ML features)
  const [hasPreviouslyApplied, setHasPreviouslyApplied] = useState("unknown");
  const [applicationDate, setApplicationDate] = useState("");
  const [applicationReferenceNumber, setApplicationReferenceNumber] = useState("");
  const [previousApplicationStatus, setPreviousApplicationStatus] =
    useState("not_applicable");
  const [wasRejected, setWasRejected] = useState("not_applicable");
  const [rejectionReason, setRejectionReason] = useState("");
  const [requiredDocumentsAvailable, setRequiredDocumentsAvailable] =
    useState("unknown");
  const [unsubmittedDocumentRequested, setUnsubmittedDocumentRequested] =
    useState("unknown");
  const [requestedDocumentDetails, setRequestedDocumentDetails] = useState("");
  const [visitedGovernmentOffice, setVisitedGovernmentOffice] = useState("unknown");
  const [receivedGuidance, setReceivedGuidance] = useState("unknown");
  const [guidanceDetails, setGuidanceDetails] = useState("");
  const [reportedDifficulty, setReportedDifficulty] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleDobChange = (value) => {
    setDob(value);
    const calculated = computeAgeFromDob(value);
    if (calculated !== "") {
      setAge(calculated);
    }
  };

  const validate = () => {
    const errs = {};
    if (!fullName.trim()) errs.fullName = "Applicant full name is required.";

    const numericAge = Number(age);
    if (!age || !Number.isFinite(numericAge) || numericAge < 1 || numericAge > 120) {
      errs.age = "Please enter a valid age between 1 and 120.";
    }

    if (!gender) errs.gender = "Please select gender.";
    if (mobileNumber && !/^[6-9]\d{9}$/.test(mobileNumber.trim())) {
      errs.mobileNumber = "Enter a valid 10-digit mobile number.";
    }
    if (!address.trim()) errs.address = "Residential address is required.";
    if (!state.trim()) errs.state = "State is required.";
    if (!district.trim()) errs.district = "District is required.";
    if (!residence) errs.residence = "Select rural or urban residence.";
    if (!livingArrangements) errs.livingArrangements = "Select living arrangement.";
    if (!we001) errs.we001 = "Select lifetime work history.";
    if (!we004) errs.we004 = "Select current working status.";

    if (annualIncome === "" || Number(annualIncome) < 0) {
      errs.annualIncome = "Enter a valid non-negative annual income.";
    }
    if (mpceAmount === "" || Number(mpceAmount) < 0) {
      errs.mpceAmount = "Enter monthly per-capita consumption expenditure (₹).";
    }
    if (!isDestitute) errs.isDestitute = "Please select an option.";
    if (!isBpl) errs.isBpl = "Please select an option.";
    if (!pensionReceiptStatus) {
      errs.pensionReceiptStatus = "Please indicate current pension receipt status.";
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!validate()) {
      setError("Please review the highlighted fields before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const citizenPayload = {
        fullName: fullName.trim(),
        age: Number(age),
        annualIncome: Number(annualIncome),
        state: state.trim(),
        district: district.trim(),
        occupation: occupation.trim() || "Not specified",
        preferredScheme,
        isDestitute:
          isDestitute === "yes" ? true : isDestitute === "no" ? false : null,
        isBpl: isBpl === "yes" ? true : isBpl === "no" ? false : null,
        hasSupportingAdultRelative:
          hasSupportingAdultRelative === "yes"
            ? true
            : hasSupportingAdultRelative === "no"
              ? false
              : null,
        ownsAssetsAboveLimit:
          ownsAssetsAboveLimit === "yes"
            ? true
            : ownsAssetsAboveLimit === "no"
              ? false
              : null,
        pensionReceiptStatus,
        administrativeInfo: {
          hasPreviouslyApplied,
          applicationDate: applicationDate || null,
          applicationReferenceNumber: applicationReferenceNumber.trim(),
          previousApplicationStatus,
          wasRejected,
          rejectionReason: rejectionReason.trim(),
          requiredDocumentsAvailable,
          unsubmittedDocumentRequested,
          requestedDocumentDetails: requestedDocumentDetails.trim(),
          visitedGovernmentOffice,
          receivedGuidance,
          guidanceDetails: guidanceDetails.trim(),
          reportedDifficulty: reportedDifficulty.trim()
        },
        mobileNumber: mobileNumber.trim(),
        gender,
        address: address.trim(),
        relationship,
        helperName: helperName.trim(),
        mpce_amount: Number(mpceAmount),
        living_arrangements: livingArrangements,
        residence,
        we001,
        we004
      };

      // Step 1: Register screened citizen in MongoDB
      const citizenResponse = await registerCitizen(citizenPayload);
      const savedCitizen = citizenResponse.citizen;
      if (!savedCitizen?._id) {
        throw new Error(
          "Citizen record was created, but no Citizen ID was returned."
        );
      }

      // Step 2: Rule-based scheme eligibility + gap classification
      const recResponse = await analyzeAndSaveRecommendation(
        savedCitizen._id,
        preferredScheme
      );
      const savedRecommendation = recResponse.recommendation || recResponse;
      if (!savedRecommendation?._id) {
        throw new Error(
          "Citizen registered, but no Application Reference ID was returned."
        );
      }

      registerOwnedApplication(savedRecommendation._id);

      // Step 3: ML Administrative-Barrier Risk Prediction & SHAP Explanation (for seniors 60-120)
      const mlInput = {
        age: Number(age),
        mpce_amount: Number(mpceAmount),
        living_arrangements: livingArrangements,
        residence,
        we001,
        we004
      };

      let mlOutcome = null;
      let shapOutcome = null;
      let mlNote = "";
      if (Number(age) >= 60 && Number(age) <= 120) {
        try {
          mlOutcome = await predictAdministrativeBarrier({
            ...mlInput,
            recommendationId: savedRecommendation._id
          });
          saveMlSnapshot(savedRecommendation._id, mlOutcome, mlInput);

          try {
            shapOutcome = await explainAdministrativeBarrier({
              ...mlInput,
              recommendationId: savedRecommendation._id
            });
            saveShapSnapshot(savedRecommendation._id, shapOutcome);
          } catch {
            // SHAP explanation can still be loaded on result view
          }
        } catch (mlErr) {
          mlNote =
            mlErr.message ||
            "ML barrier risk service is currently unavailable; rule-based screening was saved.";
        }
      } else {
        mlNote =
          "The LASI ML administrative-barrier model applies only to senior citizens aged 60–120.";
      }

      saveApplicationMeta(savedRecommendation._id, {
        relationship,
        helperName: helperName.trim(),
        gender,
        mobileLast4: mobileNumber ? mobileNumber.slice(-4) : "",
        residenceLabel: residence === "1.0" ? "Rural" : "Urban",
        district: district.trim(),
        state: state.trim(),
        mlInput,
        mlNote
      });

      navigate(`/citizen/result/${savedRecommendation._id}`, {
        state: {
          recommendation: savedRecommendation,
          citizen: savedCitizen,
          mlResult: mlOutcome,
          shapResult: shapOutcome,
          mlNote
        }
      });
    } catch (err) {
      setError(err.message || "Unable to complete preliminary screening.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="alert alert-warning" role="note">
        <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
        <div>
          <strong>Preliminary Screening Notice &amp; Privacy Protection:</strong>{" "}
          This form performs a preliminary screening only and does not constitute an official government eligibility decision.{" "}
          <strong>Do NOT enter an Aadhaar number.</strong> Aadhaar details are not collected at this stage.
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Scheme & Applicant Relationship */}
      <div className="form-section-box">
        <h2 className="form-section-title">1. Pension Scheme &amp; Applicant Relationship</h2>

        <div className="form-field" style={{ marginBottom: "18px", maxWidth: "560px" }}>
          <label htmlFor="preferred-scheme" className="form-label">
            Select Pension Scheme for Preliminary Screening <span className="form-required">*</span>
          </label>
          <select
            id="preferred-scheme"
            className="form-select"
            value={preferredScheme}
            onChange={(e) => setPreferredScheme(e.target.value)}
          >
            <option value="IGNOAPS">
              Indira Gandhi National Old Age Pension Scheme (IGNOAPS — Central NSAP)
            </option>
            <option value="TN_OAP">
              Tamil Nadu Old Age Pension Scheme (OAP — State Revenue / Social Welfare)
            </option>
          </select>
          <span className="form-help">
            {preferredScheme === "IGNOAPS"
              ? "IGNOAPS checks age 60+, BPL household status, and destitute / no-regular-subsistence criteria."
              : "Tamil Nadu OAP checks age 60+, Tamil Nadu residency, destitute status, no supporting adult legal relative, and BPL / state asset thresholds."}
          </span>
        </div>

        <div className="behalf-grid" role="radiogroup" aria-label="Applying on behalf of">
          {RELATIONSHIP_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={relationship === opt.value}
              className={`behalf-option ${relationship === opt.value ? "selected" : ""}`}
              onClick={() => setRelationship(opt.value)}
            >
              <strong>{opt.title}</strong>
              <span>{opt.desc}</span>
            </button>
          ))}
        </div>

        {relationship !== "self" && (
          <div className="form-field" style={{ maxWidth: "460px" }}>
            <label htmlFor="helper-name" className="form-label">
              Your Name (Family Member Assisting)
            </label>
            <input
              id="helper-name"
              type="text"
              className="form-input"
              placeholder="Optional: Enter your name"
              value={helperName}
              onChange={(e) => setHelperName(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Applicant Details */}
      <div className="form-section-box">
        <h2 className="form-section-title">2. Applicant Personal &amp; Address Details</h2>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="applicant-name" className="form-label">
              Applicant Full Name <span className="form-required">*</span>
            </label>
            <input
              id="applicant-name"
              type="text"
              className="form-input"
              placeholder="Enter applicant full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            {fieldErrors.fullName && (
              <span className="field-error">{fieldErrors.fullName}</span>
            )}
          </div>

          <div className="form-field">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label htmlFor="applicant-age" className="form-label">
                {ageMode === "age" ? "Applicant Age (Years)" : "Date of Birth"}{" "}
                <span className="form-required">*</span>
              </label>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ minHeight: "28px", padding: "2px 10px", fontSize: "0.78rem" }}
                onClick={() => setAgeMode((m) => (m === "age" ? "dob" : "age"))}
              >
                {ageMode === "age" ? "Use Date of Birth" : "Enter Age Directly"}
              </button>
            </div>

            {ageMode === "age" ? (
              <input
                id="applicant-age"
                type="number"
                min="1"
                max="120"
                className="form-input"
                placeholder="e.g. 68"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            ) : (
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <input
                  id="applicant-age"
                  type="date"
                  className="form-input"
                  value={dob}
                  onChange={(e) => handleDobChange(e.target.value)}
                />
                {age && (
                  <span style={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                    Age: {age}
                  </span>
                )}
              </div>
            )}
            {fieldErrors.age && <span className="field-error">{fieldErrors.age}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-gender" className="form-label">
              Gender <span className="form-required">*</span>
            </label>
            <select
              id="applicant-gender"
              className="form-select"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              required
            >
              <option value="">Select gender</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
            {fieldErrors.gender && <span className="field-error">{fieldErrors.gender}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-mobile" className="form-label">
              Applicant or Contact Mobile Number
            </label>
            <input
              id="applicant-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              className="form-input"
              placeholder="10-digit mobile number"
              value={mobileNumber}
              onChange={(e) =>
                setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
            />
            {fieldErrors.mobileNumber && (
              <span className="field-error">{fieldErrors.mobileNumber}</span>
            )}
          </div>

          <div className="form-field full-width">
            <label htmlFor="applicant-address" className="form-label">
              Residential Address <span className="form-required">*</span>
            </label>
            <input
              id="applicant-address"
              type="text"
              className="form-input"
              placeholder="House/Street, Village or Ward, Pin Code"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
            {fieldErrors.address && (
              <span className="field-error">{fieldErrors.address}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-state" className="form-label">
              State <span className="form-required">*</span>
            </label>
            <input
              id="applicant-state"
              type="text"
              className="form-input"
              value={state}
              onChange={(e) => setState(e.target.value)}
              required
            />
            {fieldErrors.state && <span className="field-error">{fieldErrors.state}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-district" className="form-label">
              District <span className="form-required">*</span>
            </label>
            <input
              id="applicant-district"
              type="text"
              className="form-input"
              placeholder="e.g. Chennai"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              required
            />
            {fieldErrors.district && (
              <span className="field-error">{fieldErrors.district}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-residence" className="form-label">
              Rural or Urban Residence <span className="form-required">*</span>
            </label>
            <select
              id="applicant-residence"
              className="form-select"
              value={residence}
              onChange={(e) => setResidence(e.target.value)}
              required
            >
              <option value="">Select residence area</option>
              <option value="1.0">Rural</option>
              <option value="2.0">Urban</option>
            </select>
            {fieldErrors.residence && (
              <span className="field-error">{fieldErrors.residence}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-living" className="form-label">
              Living Arrangement <span className="form-required">*</span>
            </label>
            <select
              id="applicant-living"
              className="form-select"
              value={livingArrangements}
              onChange={(e) => setLivingArrangements(e.target.value)}
              required
            >
              <option value="">Select living arrangement</option>
              <option value="1.0">Living alone</option>
              <option value="2.0">With spouse and/or others</option>
              <option value="3.0">With children and others</option>
              <option value="4.0">With spouse and children</option>
              <option value="5.0">With others only</option>
            </select>
            <span className="form-help">
              Used for LASI ML barrier prediction only; living alone does not automatically establish destitution.
            </span>
            {fieldErrors.livingArrangements && (
              <span className="field-error">{fieldErrors.livingArrangements}</span>
            )}
          </div>
        </div>
      </div>

      {/* Employment, Financial & Scheme Criteria */}
      <div className="form-section-box">
        <h2 className="form-section-title">3. Employment, Household Income &amp; Scheme Criteria</h2>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="applicant-occupation" className="form-label">
              Occupation / Former Work
            </label>
            <input
              id="applicant-occupation"
              type="text"
              className="form-input"
              placeholder="e.g. Agricultural worker, Retired, Homemaker"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="applicant-we001" className="form-label">
              Worked for at least 3 months in lifetime? <span className="form-required">*</span>
            </label>
            <select
              id="applicant-we001"
              className="form-select"
              value={we001}
              onChange={(e) => setWe001(e.target.value)}
              required
            >
              <option value="">Select answer</option>
              <option value="1.0">Yes</option>
              <option value="2.0">No</option>
            </select>
            {fieldErrors.we001 && <span className="field-error">{fieldErrors.we001}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-we004" className="form-label">
              Currently working? <span className="form-required">*</span>
            </label>
            <select
              id="applicant-we004"
              className="form-select"
              value={we004}
              onChange={(e) => setWe004(e.target.value)}
              required
            >
              <option value="">Select answer</option>
              <option value="1.0">Yes</option>
              <option value="2.0">No</option>
              <option value="Not recorded">Not known / Prefer not to say</option>
            </select>
            {fieldErrors.we004 && <span className="field-error">{fieldErrors.we004}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-income" className="form-label">
              Annual Household Income (₹) <span className="form-required">*</span>
            </label>
            <input
              id="applicant-income"
              type="number"
              min="0"
              className="form-input"
              placeholder="e.g. 48000"
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              required
            />
            {fieldErrors.annualIncome && (
              <span className="field-error">{fieldErrors.annualIncome}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-mpce" className="form-label">
              Monthly Per-Capita Consumption Expenditure (₹) <span className="form-required">*</span>
            </label>
            <input
              id="applicant-mpce"
              type="number"
              min="0"
              step="0.01"
              className="form-input"
              placeholder="e.g. 1800"
              value={mpceAmount}
              onChange={(e) => setMpceAmount(e.target.value)}
              required
            />
            <span className="form-help">
              Used by the LASI ML barrier risk model only; MPCE does not establish BPL status.
            </span>
            {fieldErrors.mpceAmount && (
              <span className="field-error">{fieldErrors.mpceAmount}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-destitute" className="form-label">
              Does the applicant have little or no regular means of support (destitute)?{" "}
              <span className="form-required">*</span>
            </label>
            <select
              id="applicant-destitute"
              className="form-select"
              value={isDestitute}
              onChange={(e) => setIsDestitute(e.target.value)}
              required
            >
              <option value="">Select an answer</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unknown">Not known</option>
            </select>
            {fieldErrors.isDestitute && (
              <span className="field-error">{fieldErrors.isDestitute}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="applicant-bpl" className="form-label">
              Is the applicant from a Below Poverty Line (BPL) household?{" "}
              <span className="form-required">*</span>
            </label>
            <select
              id="applicant-bpl"
              className="form-select"
              value={isBpl}
              onChange={(e) => setIsBpl(e.target.value)}
              required
            >
              <option value="">Select an answer</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="unknown">Not known</option>
            </select>
            {fieldErrors.isBpl && <span className="field-error">{fieldErrors.isBpl}</span>}
          </div>

          {preferredScheme === "TN_OAP" && (
            <>
              <div className="form-field">
                <label htmlFor="applicant-supporting-relative" className="form-label">
                  Does the applicant have an adult legal relative (18+) supporting them?
                </label>
                <select
                  id="applicant-supporting-relative"
                  className="form-select"
                  value={hasSupportingAdultRelative}
                  onChange={(e) => setHasSupportingAdultRelative(e.target.value)}
                >
                  <option value="">Not confirmed / Unknown</option>
                  <option value="no">No (No supporting adult legal relative)</option>
                  <option value="yes">Yes (Has capable supporting adult relative)</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="applicant-assets-limit" className="form-label">
                  Does the applicant own fixed assets above state OAP threshold (₹50,000)?
                </label>
                <select
                  id="applicant-assets-limit"
                  className="form-select"
                  value={ownsAssetsAboveLimit}
                  onChange={(e) => setOwnsAssetsAboveLimit(e.target.value)}
                >
                  <option value="">Not confirmed / Unknown</option>
                  <option value="no">No (Within state asset limit)</option>
                  <option value="yes">Yes (Above state asset limit)</option>
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Section 4: Pension Receipt Status */}
      <div className="form-section-box">
        <h2 className="form-section-title">4. Current Old Age Pension Receipt Status</h2>
        <div className="form-grid">
          <div className="form-field full-width" style={{ maxWidth: "560px" }}>
            <label htmlFor="pension-receipt-status" className="form-label">
              Is the applicant currently receiving an Old Age Pension?{" "}
              <span className="form-required">*</span>
            </label>
            <select
              id="pension-receipt-status"
              className="form-select"
              value={pensionReceiptStatus}
              onChange={(e) => setPensionReceiptStatus(e.target.value)}
              required
            >
              <option value="">Select current pension receipt status</option>
              <option value="not_receiving">No — Not receiving pension</option>
              <option value="receiving">Yes — Currently receiving pension</option>
              <option value="unknown">Unknown / Not sure</option>
            </select>
            <span className="form-help">
              Collected separately from eligibility rules to identify eligible citizens who are not receiving pension.
            </span>
            {fieldErrors.pensionReceiptStatus && (
              <span className="field-error">{fieldErrors.pensionReceiptStatus}</span>
            )}
          </div>
        </div>
      </div>

      {/* Section 5: Separate Administrative Information */}
      <div className="form-section-box">
        <h2 className="form-section-title">
          5. Administrative Application &amp; Document Details (Optional)
        </h2>
        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: "14px" }}>
          Helps officers understand prior application attempts, missing documents, or office guidance. Kept strictly separate from the LASI ML model features.
        </p>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="admin-prev-applied" className="form-label">
              Has the applicant previously applied for this pension?
            </label>
            <select
              id="admin-prev-applied"
              className="form-select"
              value={hasPreviouslyApplied}
              onChange={(e) => setHasPreviouslyApplied(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="admin-app-date" className="form-label">
              Previous Application Date (if applied)
            </label>
            <input
              id="admin-app-date"
              type="date"
              className="form-input"
              value={applicationDate}
              onChange={(e) => setApplicationDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-ref-no" className="form-label">
              Previous Application Reference Number (if available)
            </label>
            <input
              id="admin-ref-no"
              type="text"
              className="form-input"
              placeholder="e.g. e-Sevai / Taluk acknowledgment number"
              value={applicationReferenceNumber}
              onChange={(e) => setApplicationReferenceNumber(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-prev-status" className="form-label">
              Previous Application Status
            </label>
            <select
              id="admin-prev-status"
              className="form-select"
              value={previousApplicationStatus}
              onChange={(e) => setPreviousApplicationStatus(e.target.value)}
            >
              <option value="not_applicable">Not applicable</option>
              <option value="pending">Pending / Under process</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="admin-was-rejected" className="form-label">
              Was a previous application officially rejected?
            </label>
            <select
              id="admin-was-rejected"
              className="form-select"
              value={wasRejected}
              onChange={(e) => setWasRejected(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="admin-rejection-reason" className="form-label">
              Officially Communicated Rejection Reason (if any)
            </label>
            <input
              id="admin-rejection-reason"
              type="text"
              className="form-input"
              placeholder="Enter communicated reason, if known"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-docs-avail" className="form-label">
              Are required supporting documents available (Age proof, Ration/BPL card, Bank passbook)?
            </label>
            <select
              id="admin-docs-avail"
              className="form-select"
              value={requiredDocumentsAvailable}
              onChange={(e) => setRequiredDocumentsAvailable(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="admin-doc-requested" className="form-label">
              Was any document requested that could not be submitted?
            </label>
            <select
              id="admin-doc-requested"
              className="form-select"
              value={unsubmittedDocumentRequested}
              onChange={(e) => setUnsubmittedDocumentRequested(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full-width">
            <label htmlFor="admin-doc-details" className="form-label">
              Details of Missing / Requested Documents (if any)
            </label>
            <input
              id="admin-doc-details"
              type="text"
              className="form-input"
              placeholder="e.g. Income certificate or BPL smart card update pending"
              value={requestedDocumentDetails}
              onChange={(e) => setRequestedDocumentDetails(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-visited-office" className="form-label">
              Has the citizen visited the concerned government office (VAO / Taluk / e-Sevai)?
            </label>
            <select
              id="admin-visited-office"
              className="form-select"
              value={visitedGovernmentOffice}
              onChange={(e) => setVisitedGovernmentOffice(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="admin-received-guidance" className="form-label">
              Was guidance received during office visit?
            </label>
            <select
              id="admin-received-guidance"
              className="form-select"
              value={receivedGuidance}
              onChange={(e) => setReceivedGuidance(e.target.value)}
            >
              {ADMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full-width">
            <label htmlFor="admin-guidance-details" className="form-label">
              Details of Office Guidance Received (if any)
            </label>
            <input
              id="admin-guidance-details"
              type="text"
              className="form-input"
              placeholder="e.g. Asked to apply via TN e-Sevai or return with BPL smart card"
              value={guidanceDetails}
              onChange={(e) => setGuidanceDetails(e.target.value)}
            />
          </div>

          <div className="form-field full-width">
            <label htmlFor="admin-difficulty" className="form-label">
              Any Additional Administrative Difficulty Reported
            </label>
            <textarea
              id="admin-difficulty"
              className="form-textarea"
              placeholder="Describe any difficulty faced (e.g. mobility issues, travel distance, name mismatch, unclear instructions)"
              value={reportedDifficulty}
              onChange={(e) => setReportedDifficulty(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: 0 }}>
          By submitting, your details are saved for preliminary screening and queued for human officer review.
        </p>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          <Send size={17} aria-hidden="true" />
          <span>{submitting ? "Submitting for Screening..." : "Submit for Preliminary Screening"}</span>
        </button>
      </div>
    </form>
  );
}
