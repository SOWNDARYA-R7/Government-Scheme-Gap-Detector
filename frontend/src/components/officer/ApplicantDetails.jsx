import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Brain, AlertTriangle, Info, ShieldCheck } from "lucide-react";
import {
  getRecommendationById,
  predictAdministrativeBarrier,
  explainAdministrativeBarrier,
  maskMobileNumber
} from "../../services/api";
import { useAuth } from "../../context/useAuth";
import StatusBadge from "../common/StatusBadge";
import Loading from "../common/Loading";
import SHAPExplanation from "./SHAPExplanation";
import HumanVerification from "./HumanVerification";

const CHECK_LABELS = {
  age: "Age Criterion (60+ years)",
  destitution: "Destitution Criterion",
  bplStatus: "Below Poverty Line (BPL) Criterion",
  tamilNaduResidency: "Tamil Nadu Residency Criterion",
  familySupport: "No Supporting Adult Relative Criterion",
  bplOrAssetLimit: "BPL / State Asset Threshold Criterion"
};

export default function ApplicantDetails({ verificationFocus = false }) {
  const { id } = useParams();
  const {
    mlResultsByRecId,
    saveMlSnapshot,
    shapResultsByRecId,
    saveShapSnapshot,
    applicationMetaByRecId
  } = useAuth();

  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [mlInput, setMlInput] = useState({
    age: "",
    mpce_amount: "",
    living_arrangements: "",
    residence: "",
    we001: "",
    we004: ""
  });
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState("");
  const [shapLoading, setShapLoading] = useState(false);
  const [shapError, setShapError] = useState("");

  useEffect(() => {
    let active = true;
    getRecommendationById(id)
      .then((data) => {
        if (!active) return;
        const found = data.recommendation;
        if (!found) {
          setError("Application not found.");
          return;
        }
        setRecommendation(found);
        const c = found.citizen || {};
        const initialInput = {
          age: c.age ? String(c.age) : "",
          mpce_amount:
            c.mpce_amount !== null && c.mpce_amount !== undefined
              ? String(c.mpce_amount)
              : "",
          living_arrangements: c.living_arrangements || "",
          residence: c.residence || "",
          we001: c.we001 || "",
          we004: c.we004 || ""
        };
        setMlInput(initialInput);

        const hasAllSix =
          Number(initialInput.age) >= 60 &&
          Number(initialInput.age) <= 120 &&
          initialInput.mpce_amount !== "" &&
          initialInput.living_arrangements &&
          initialInput.residence &&
          initialInput.we001 &&
          initialInput.we004;

        const hasSavedMl =
          found.mlPrediction?.prediction !== null &&
          found.mlPrediction?.prediction !== undefined;
        const hasSavedShap = found.shapExplanation?.contributions?.length > 0;

        if (hasAllSix && (!hasSavedMl || !hasSavedShap)) {
          const payload = {
            age: Number(initialInput.age),
            mpce_amount: Number(initialInput.mpce_amount),
            living_arrangements: initialInput.living_arrangements,
            residence: initialInput.residence,
            we001: initialInput.we001,
            we004: initialInput.we004,
            recommendationId: id
          };
          if (!hasSavedMl) {
            predictAdministrativeBarrier(payload)
              .then((pred) => {
                if (active) saveMlSnapshot(id, pred, payload);
              })
              .catch((mlErr) => {
                if (active) setMlError(mlErr.message || "Unable to load ML prediction.");
              });
          }
          if (!hasSavedShap) {
            explainAdministrativeBarrier(payload)
              .then((exp) => {
                if (active) saveShapSnapshot(id, exp);
              })
              .catch((expErr) => {
                if (active) setShapError(expErr.message || "Unable to load SHAP explanation.");
              });
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load applicant details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, saveMlSnapshot, saveShapSnapshot]);

  const persistedMl =
    recommendation?.mlPrediction?.prediction !== null &&
    recommendation?.mlPrediction?.prediction !== undefined
      ? recommendation.mlPrediction
      : null;
  const persistedShap =
    recommendation?.shapExplanation?.contributions?.length > 0
      ? recommendation.shapExplanation
      : null;

  const mlSnapshot = mlResultsByRecId[id]?.result || persistedMl || null;
  const shapSnapshot = shapResultsByRecId[id] || persistedShap || null;
  const meta = applicationMetaByRecId[id];

  const handleRunMlAndShap = async (event) => {
    event.preventDefault();
    setMlError("");
    setShapError("");

    const payload = {
      age: Number(mlInput.age),
      mpce_amount: Number(mlInput.mpce_amount),
      living_arrangements: mlInput.living_arrangements,
      residence: mlInput.residence,
      we001: mlInput.we001,
      we004: mlInput.we004
    };

    if (
      !payload.age ||
      payload.age < 60 ||
      payload.age > 120 ||
      mlInput.mpce_amount === "" ||
      !payload.living_arrangements ||
      !payload.residence ||
      !payload.we001 ||
      !payload.we004
    ) {
      setMlError(
        "All six LASI survey features are required, and age must be between 60 and 120 for ML prediction."
      );
      return;
    }

    setMlLoading(true);
    try {
      const pred = await predictAdministrativeBarrier({
        ...payload,
        recommendationId: id
      });
      saveMlSnapshot(id, pred, payload);

      setShapLoading(true);
      try {
        const exp = await explainAdministrativeBarrier({
          ...payload,
          recommendationId: id
        });
        saveShapSnapshot(id, exp);
      } catch (expErr) {
        setShapError(expErr.message || "Unable to load SHAP explanation.");
      } finally {
        setShapLoading(false);
      }
    } catch (err) {
      setMlError(err.message || "Unable to run ML prediction.");
    } finally {
      setMlLoading(false);
    }
  };

  const handleExplainExisting = async () => {
    const savedInput = mlResultsByRecId[id]?.input || mlInput;
    setShapError("");
    setShapLoading(true);
    try {
      const exp = await explainAdministrativeBarrier({
        age: Number(savedInput.age),
        mpce_amount: Number(savedInput.mpce_amount),
        living_arrangements: savedInput.living_arrangements,
        residence: savedInput.residence,
        we001: savedInput.we001,
        we004: savedInput.we004,
        recommendationId: id
      });
      saveShapSnapshot(id, exp);
    } catch (err) {
      setShapError(err.message || "SHAP explanation failed.");
    } finally {
      setShapLoading(false);
    }
  };

  if (loading) {
    return <Loading message="Loading applicant case details..." />;
  }

  if (error || !recommendation) {
    return (
      <div className="card">
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <span>{error || "Applicant record unavailable."}</span>
        </div>
        <Link to="/officer/dashboard" className="btn btn-primary">
          Back to Officer Dashboard
        </Link>
      </div>
    );
  }

  const citizen = recommendation.citizen || {};
  const adminInfo = citizen.administrativeInfo || {};
  const summary = recommendation.eligibilitySummary || {};
  const pensionStatus =
    recommendation.pensionReceiptStatus || citizen.pensionReceiptStatus || "unknown";
  const gapStatus = recommendation.gapStatus || "eligibility_incomplete";
  const maskedMobile = meta?.mobileLast4
    ? `******${meta.mobileLast4}`
    : maskMobileNumber(citizen.mobileNumber);

  return (
    <div className="officer-verification-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {verificationFocus ? "Human Verification" : "Applicant Details"} —{" "}
            {citizen.fullName || "Applicant"}
          </h1>
          <p className="page-subtitle">
            Application ID: <strong>{recommendation._id}</strong> | Citizen Code:{" "}
            <strong>{citizen.citizenCode || "N/A"}</strong>
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link to="/officer/dashboard" className="btn btn-outline btn-sm">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
          {!verificationFocus && (
            <Link
              to={`/officer/verify/${recommendation._id}`}
              className="btn btn-primary btn-sm"
            >
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Open Verification View</span>
            </Link>
          )}
        </div>
      </div>

      <div className="details-layout">
        {/* 1. Citizen Details */}
        <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">1. Citizen Profile &amp; Pension Gap Status</h2>
                <p className="card-subtitle">
                  Scheme: {recommendation.schemeName} ({recommendation.schemeCode})
                </p>
              </div>
              <StatusBadge type="gap" value={gapStatus} />
            </div>

            <div className="info-kv-grid">
              <div className="info-kv-item">
                <span className="info-kv-label">Full Name</span>
                <span className="info-kv-value">{citizen.fullName || "N/A"}</span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Age / Gender</span>
                <span className="info-kv-value">
                  {citizen.age ?? "N/A"} yrs {citizen.gender ? `(${citizen.gender})` : ""}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">District &amp; State</span>
                <span className="info-kv-value">
                  {citizen.district || "N/A"}, {citizen.state || "N/A"}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Mobile Number (Masked)</span>
                <span className="info-kv-value">{maskedMobile}</span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Annual Income</span>
                <span className="info-kv-value">
                  {citizen.annualIncome !== undefined
                    ? `₹${Number(citizen.annualIncome).toLocaleString("en-IN")}`
                    : "N/A"}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Occupation</span>
                <span className="info-kv-value">{citizen.occupation || "Not specified"}</span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Submitted On Behalf Of</span>
                <span className="info-kv-value" style={{ textTransform: "capitalize" }}>
                  {(citizen.relationship || meta?.relationship || "self").replace("_", " ")}
                  {citizen.helperName ? ` (by ${citizen.helperName})` : ""}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Reported Pension Receipt Status</span>
                <div style={{ marginTop: "4px" }}>
                  <StatusBadge type="pension" value={pensionStatus} />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Rule-Based Eligibility Assessment */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">2. Rule-Based Eligibility Assessment</h2>
                <p className="card-subtitle">
                  Evaluated separately from pension receipt and ML barrier prediction
                </p>
              </div>
              <StatusBadge type="eligibility" value={recommendation.eligibilityStatus} />
            </div>

            <ul className="criteria-list">
              {Object.entries(recommendation.criteriaChecks || {}).map(([key, val]) => (
                <li className="criteria-item" key={key}>
                  <span>{CHECK_LABELS[key] || key}</span>
                  <StatusBadge type="check" value={val} />
                </li>
              ))}
            </ul>

            {(summary.satisfiedRules || []).length > 0 && (
              <div style={{ marginTop: "10px" }}>
                <strong style={{ fontSize: "0.9rem", color: "var(--color-green-800)" }}>
                  Satisfied Rules:
                </strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                  {summary.satisfiedRules.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {(summary.unsatisfiedRules || []).length > 0 && (
              <div style={{ marginTop: "10px" }}>
                <strong style={{ fontSize: "0.9rem", color: "var(--color-red-800)" }}>
                  Unsatisfied Rules:
                </strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                  {summary.unsatisfiedRules.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {(summary.missingInformation || []).length > 0 && (
              <div style={{ marginTop: "10px" }}>
                <strong style={{ fontSize: "0.9rem", color: "var(--color-yellow-900)" }}>
                  Missing / Unverified Criteria:
                </strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                  {summary.missingInformation.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {(recommendation.reasons || []).length > 0 && (
              <div style={{ marginTop: "10px" }}>
                <strong style={{ fontSize: "0.9rem" }}>Rule Evaluation Reasons:</strong>
                <ul style={{ margin: "4px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                  {recommendation.reasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* 3. Administrative Information & Document Status */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">3. Administrative Information &amp; Documents</h2>
                <p className="card-subtitle">
                  Citizen-reported application history, office visits, and document readiness
                </p>
              </div>
            </div>

            <div className="info-kv-grid">
              <div className="info-kv-item">
                <span className="info-kv-label">Previously Applied</span>
                <span className="info-kv-value">{adminInfo.hasPreviouslyApplied || "unknown"}</span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Previous Ref / Status</span>
                <span className="info-kv-value">
                  {adminInfo.applicationReferenceNumber || "N/A"} ({adminInfo.previousApplicationStatus || "not_applicable"})
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Was Application Rejected</span>
                <span className="info-kv-value">
                  {adminInfo.wasRejected || "not_applicable"}
                  {adminInfo.rejectionReason ? ` — ${adminInfo.rejectionReason}` : ""}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Required Documents Available</span>
                <span className="info-kv-value">{adminInfo.requiredDocumentsAvailable || "unknown"}</span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Requested Unsubmitted Docs</span>
                <span className="info-kv-value">
                  {adminInfo.unsubmittedDocumentRequested || "unknown"}
                  {adminInfo.requestedDocumentDetails ? ` — ${adminInfo.requestedDocumentDetails}` : ""}
                </span>
              </div>
              <div className="info-kv-item">
                <span className="info-kv-label">Visited Office / Guidance</span>
                <span className="info-kv-value">
                  Office: {adminInfo.visitedGovernmentOffice || "unknown"} | Guidance: {adminInfo.receivedGuidance || "unknown"}
                </span>
              </div>
              <div className="info-kv-item" style={{ gridColumn: "1 / -1" }}>
                <span className="info-kv-label">Reported Administrative Difficulty</span>
                <span className="info-kv-value">
                  {adminInfo.reportedDifficulty || "None reported"}
                </span>
              </div>
            </div>
          </section>

          {/* Human Verification Panel & Audit History */}
          <HumanVerification
            recommendation={recommendation}
            onUpdated={(updated) =>
              setRecommendation((prev) => ({
                ...prev,
                ...updated,
                citizen: prev?.citizen || updated.citizen
              }))
            }
          />

          {/* 4. ML Administrative Barrier Risk Prediction & SHAP (Full Width) */}
          <div className="details-span-full">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">4. Administrative Barrier Risk Prediction &amp; SHAP</h2>
                <p className="card-subtitle">
                  LASI survey ML model (decision support only—not legal eligibility)
                </p>
              </div>
              <Brain size={22} color="var(--color-red-700)" aria-hidden="true" />
            </div>

            {mlSnapshot ? (
              <div
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border-warm)",
                  borderRadius: "var(--radius-sm)",
                  padding: "16px",
                  marginBottom: "14px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "8px" }}>
                  <div>
                    <strong>Predicted Category:</strong> {mlSnapshot.prediction_label}
                  </div>
                  <div>
                    <strong>Administrative Barrier Probability:</strong>{" "}
                    {(Number(mlSnapshot.barrier_probability) * 100).toFixed(2)}%
                  </div>
                </div>
                <p style={{ margin: "0 0 12px", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                  {mlSnapshot.interpretation}
                </p>

                {!shapSnapshot && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleExplainExisting}
                    disabled={shapLoading}
                  >
                    {shapLoading ? "Generating SHAP Explanation..." : "Generate SHAP Explanation"}
                  </button>
                )}
              </div>
            ) : (
              <div className="alert alert-info">
                <Info size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                <span>
                  Confirm or enter the six LASI survey features below (for applicants aged 60–120) to run live Administrative Barrier Risk Prediction and SHAP explanation.
                </span>
              </div>
            )}

            {mlError && (
              <div className="alert alert-error">
                <AlertTriangle size={18} />
                <span>{mlError}</span>
              </div>
            )}

            {shapError && (
              <div className="alert alert-error">
                <AlertTriangle size={18} />
                <span>{shapError}</span>
              </div>
            )}

            {shapSnapshot && (
              <SHAPExplanation
                explanation={shapSnapshot}
                featureValues={{
                  age: mlInput.age || citizen.age,
                  mpce_amount:
                    mlInput.mpce_amount !== ""
                      ? mlInput.mpce_amount
                      : citizen.mpce_amount,
                  living_arrangements:
                    mlInput.living_arrangements || citizen.living_arrangements,
                  residence: mlInput.residence || citizen.residence,
                  we001: mlInput.we001 || citizen.we001,
                  we004: mlInput.we004 || citizen.we004
                }}
              />
            )}

            <form onSubmit={handleRunMlAndShap} style={{ marginTop: "18px", borderTop: "1px solid var(--border-color)", paddingTop: "16px" }}>
              <h3 style={{ fontSize: "1rem", marginBottom: "12px" }}>
                {mlSnapshot ? "Re-run ML & SHAP Assessment" : "Run Live ML & SHAP Assessment"}
              </h3>
              <div className="ml-assessment-grid">
                <div className="form-field">
                  <label htmlFor="officer-ml-age" className="form-label">Age (60–120)</label>
                  <input
                    id="officer-ml-age"
                    type="number"
                    min="60"
                    max="120"
                    className="form-input"
                    value={mlInput.age}
                    onChange={(e) => setMlInput((p) => ({ ...p, age: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="officer-ml-mpce" className="form-label">MPCE Amount (₹)</label>
                  <input
                    id="officer-ml-mpce"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    placeholder="e.g. 1800"
                    value={mlInput.mpce_amount}
                    onChange={(e) => setMlInput((p) => ({ ...p, mpce_amount: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="officer-ml-res" className="form-label">Residence</label>
                  <select
                    id="officer-ml-res"
                    className="form-select"
                    value={mlInput.residence}
                    onChange={(e) => setMlInput((p) => ({ ...p, residence: e.target.value }))}
                  >
                    <option value="">Select residence</option>
                    <option value="1.0">Rural</option>
                    <option value="2.0">Urban</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="officer-ml-living" className="form-label">Living Arrangement</label>
                  <select
                    id="officer-ml-living"
                    className="form-select"
                    value={mlInput.living_arrangements}
                    onChange={(e) =>
                      setMlInput((p) => ({ ...p, living_arrangements: e.target.value }))
                    }
                  >
                    <option value="">Select arrangement</option>
                    <option value="1.0">Living alone</option>
                    <option value="2.0">With spouse and/or others</option>
                    <option value="3.0">With children and others</option>
                    <option value="4.0">With spouse and children</option>
                    <option value="5.0">With others only</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="officer-ml-we001" className="form-label">Lifetime Work (3+ mo)</label>
                  <select
                    id="officer-ml-we001"
                    className="form-select"
                    value={mlInput.we001}
                    onChange={(e) => setMlInput((p) => ({ ...p, we001: e.target.value }))}
                  >
                    <option value="">Select answer</option>
                    <option value="1.0">Yes</option>
                    <option value="2.0">No</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="officer-ml-we004" className="form-label">Currently Working</label>
                  <select
                    id="officer-ml-we004"
                    className="form-select"
                    value={mlInput.we004}
                    onChange={(e) => setMlInput((p) => ({ ...p, we004: e.target.value }))}
                  >
                    <option value="">Select answer</option>
                    <option value="1.0">Yes</option>
                    <option value="2.0">No</option>
                    <option value="Not recorded">Not recorded</option>
                  </select>
                </div>
              </div>
              <div style={{ marginTop: "14px" }}>
                <button type="submit" className="btn btn-secondary btn-sm" disabled={mlLoading || shapLoading}>
                  {mlLoading || shapLoading
                    ? "Running ML & SHAP..."
                    : "Run ML Prediction & SHAP Explanation"}
                </button>
              </div>
            </form>
          </section>
          </div>
      </div>
    </div>
  );
}
