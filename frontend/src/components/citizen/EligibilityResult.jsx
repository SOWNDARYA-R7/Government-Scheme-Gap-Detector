import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { CheckCircle2, AlertTriangle, ArrowLeft, HelpCircle } from "lucide-react";
import { getRecommendationById, getRecommendations } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import StatusBadge from "../common/StatusBadge";
import Loading from "../common/Loading";

const CHECK_LABELS = {
  age: "Age Criterion (60+ years)",
  destitution: "Destitution Criterion",
  bplStatus: "Below Poverty Line (BPL) Criterion",
  tamilNaduResidency: "Tamil Nadu Residency Criterion",
  familySupport: "No Supporting Adult Relative Criterion",
  bplOrAssetLimit: "BPL / State Asset Threshold Criterion"
};

const CITIZEN_VERIFICATION_CHECKLIST = [
  {
    title: "Living Arrangement",
    question:
      "Are adult children or household members actually providing financial support?"
  },
  {
    title: "Applicant Age",
    question: "Verify the citizen's date of birth and official age proof document."
  },
  {
    title: "Monthly Consumption Expenditure",
    question:
      "Confirm the reported monthly household expenditure and whether the household holds an official BPL or Ration card."
  },
  {
    title: "Current Employment",
    question:
      "Confirm whether the citizen is currently employed or earning regular wages."
  },
  {
    title: "Residence Area",
    question:
      "Verify permanent residence details (village/panchayat or rural address)."
  },
  {
    title: "Lifetime Work History",
    question:
      "Confirm past employment history and current sources of livelihood."
  }
];

function getSimpleGapSummary(gapStatus) {
  switch (gapStatus) {
    case "eligible_not_receiving":
      return "Preliminary checks suggest you may qualify for this scheme, and you reported not currently receiving this pension.";
    case "eligible_receiving":
      return "Preliminary checks suggest you qualify for this scheme, and you reported already receiving this pension.";
    case "eligible_pension_unknown":
      return "Preliminary checks suggest you may qualify for this scheme. Current pension receipt status is marked as unknown.";
    case "not_eligible":
      return "Based on the details provided, one or more preliminary scheme criteria are not met.";
    default:
      return "Some details are missing or need verification before preliminary eligibility can be confirmed.";
  }
}

function getCitizenNextSteps(recommendation, gapStatus) {
  if (recommendation.recommendedNextSteps) {
    return recommendation.recommendedNextSteps;
  }
  if (gapStatus === "eligible_not_receiving") {
    return recommendation.schemeCode === "TN_OAP"
      ? "You may proceed to check official requirements at your nearest Village Administrative Officer (VAO), Taluk Office, or Tamil Nadu e-Sevai centre after officer verification."
      : "You may proceed to check official requirements at your nearest Gram Panchayat, Block Development Office, or Urban Local Body after officer verification.";
  }
  if (gapStatus === "eligible_receiving") {
    return "You reported already receiving this pension. Watch your portal notifications for any status updates.";
  }
  if (
    recommendation.eligibilityStatus === "more_information_required" ||
    recommendation.eligibilityStatus === "manual_verification_required"
  ) {
    return "Please keep supporting age, residence, and BPL/income documents ready in case additional verification is requested.";
  }
  return "Review the unsatisfied conditions listed in the eligibility breakdown. You may submit a new screening if your details change.";
}

function buildTimeline(status) {
  return [
    {
      label: "Submitted",
      desc: "Preliminary application recorded",
      state: "completed"
    },
    {
      label: "Under Review",
      desc: "Assigned for officer review",
      state: status === "pending" ? "current" : "completed"
    },
    {
      label:
        status === "referred_to_office"
          ? "Referred to Office"
          : "Additional Information",
      desc:
        status === "additional_info_required"
          ? "Further details requested"
          : status === "referred_to_office"
            ? "Visit concerned office with documents"
            : "If requested by officer",
      state:
        status === "additional_info_required" || status === "referred_to_office"
          ? "current"
          : status === "verified" || status === "rejected"
            ? "completed"
            : ""
    },
    {
      label: status === "rejected" ? "Rejected" : "Verified",
      desc:
        status === "verified"
          ? "Guidance issued by officer"
          : status === "rejected"
            ? "Not approved at screening stage"
            : "Awaiting final officer review",
      state:
        status === "verified"
          ? "completed"
          : status === "rejected"
            ? "rejected"
            : ""
    }
  ];
}

export default function EligibilityResult() {
  const { id } = useParams();
  const location = useLocation();
  const { officerNotesByRecId, citizenAppIds } = useAuth();

  const stateRec = location.state?.recommendation || null;

  const [recommendation, setRecommendation] = useState(stateRec);
  const [loading, setLoading] = useState(!stateRec);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const targetId = id || citizenAppIds[0];
      try {
        let found = null;
        if (targetId) {
          const single = await getRecommendationById(targetId);
          found = single.recommendation;
        } else {
          const list = await getRecommendations();
          found = (list.recommendations || [])[0] || null;
        }
        if (!active) return;
        if (found) {
          setRecommendation(found);
        } else if (!stateRec) {
          setError("Application record could not be found.");
        }
      } catch (err) {
        if (active && !stateRec) {
          setError(err.message || "Unable to load screening result.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, citizenAppIds, stateRec]);

  if (loading) {
    return <Loading message="Loading preliminary screening result..." />;
  }

  if (error || !recommendation) {
    return (
      <div className="card">
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <span>{error || "No screening result selected."}</span>
        </div>
        <Link to="/citizen/screener" className="btn btn-primary">
          Start New Eligibility Screening
        </Link>
      </div>
    );
  }

  const officerNote = officerNotesByRecId[recommendation._id];
  const effectiveStatus =
    officerNote?.sessionStatus || recommendation.verificationStatus || "pending";

  const pensionStatus =
    recommendation.pensionReceiptStatus ||
    recommendation.citizen?.pensionReceiptStatus ||
    "unknown";
  const gapStatus = recommendation.gapStatus || "eligibility_incomplete";
  const summary = recommendation.eligibilitySummary || {};
  const adminInfo = recommendation.citizen?.administrativeInfo || {};

  const timelineSteps = buildTimeline(effectiveStatus);
  const nextStepsGuidance = getCitizenNextSteps(recommendation, gapStatus);

  return (
    <div className="citizen-result-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Preliminary Screening Result</h1>
          <p className="page-subtitle">
            Application Reference: <strong>{recommendation._id}</strong> | Citizen Code:{" "}
            <strong>
              {recommendation.citizen?.citizenCode ||
                location.state?.citizen?.citizenCode ||
                "N/A"}
            </strong>
          </p>
        </div>
        <Link to="/citizen/applications" className="btn btn-outline btn-sm">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>My Applications</span>
        </Link>
      </div>

      <div className="alert alert-success" role="status">
        <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
        <div>
          <strong>Preliminary Screening Only:</strong>{" "}
          {summary.preliminaryNotice ||
            "Your details have been submitted for preliminary screening. This is not an official government eligibility decision; final approval is subject to verification by an authorised officer."}
        </div>
      </div>

      {/* Summary Across Screening Dimensions */}
      <section className="citizen-summary-grid" aria-label="Screening summary">
        <article className="card">
          <span className="info-kv-label">1. Rule-Based Scheme Eligibility</span>
          <div style={{ margin: "8px 0" }}>
            <StatusBadge type="eligibility" value={recommendation.eligibilityStatus} />
          </div>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
            <strong>{recommendation.schemeName}</strong>
          </p>
        </article>

        <article className="card">
          <span className="info-kv-label">2. Reported Pension Receipt Status</span>
          <div style={{ margin: "8px 0" }}>
            <StatusBadge type="pension" value={pensionStatus} />
          </div>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
            {pensionStatus === "not_receiving"
              ? "Reported as not currently receiving this pension."
              : pensionStatus === "receiving"
                ? "Reported as currently receiving this pension."
                : "Current pension receipt status is marked as unknown."}
          </p>
        </article>

        <article className="card">
          <span className="info-kv-label">3. Scheme Gap Classification</span>
          <div style={{ margin: "8px 0" }}>
            <StatusBadge type="gap" value={gapStatus} />
          </div>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
            {getSimpleGapSummary(gapStatus)}
          </p>
        </article>
      </section>

      {/* Main Two-Column Section: Left = Eligibility Explanation, Right = Application Status & Next Steps */}
      <div className="result-split-grid">
        {/* Rule-Based Eligibility Explanation */}
        <section className="card" aria-labelledby="rule-screening-heading">
          <div className="card-header">
            <div>
              <h2 id="rule-screening-heading" className="card-title">
                Eligibility Explanation (Rule-Based)
              </h2>
              <p className="card-subtitle">
                Scheme: {recommendation.schemeName} ({recommendation.schemeCode})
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
            <div style={{ marginTop: "12px" }}>
              <strong style={{ fontSize: "0.9rem", color: "var(--color-green-800)" }}>
                Satisfied Conditions:
              </strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                {summary.satisfiedRules.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {(summary.unsatisfiedRules || []).length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <strong style={{ fontSize: "0.9rem", color: "var(--color-red-800)" }}>
                Conditions Not Satisfied:
              </strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                {summary.unsatisfiedRules.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {(summary.unverifiedRules || []).length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <strong style={{ fontSize: "0.9rem", color: "var(--color-yellow-900)" }}>
                Needs Verification / Missing Information:
              </strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                {(summary.missingInformation?.length > 0
                  ? summary.missingInformation
                  : summary.unverifiedRules
                ).map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {(recommendation.reasons || []).length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <strong style={{ fontSize: "0.9rem" }}>Rule Notes:</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: "20px", color: "var(--text-secondary)" }}>
                {recommendation.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Application Status & Next Steps */}
        <section className="card" aria-labelledby="citizen-status-heading">
          <div className="card-header">
            <div>
              <h2 id="citizen-status-heading" className="card-title">
                Application Status &amp; Next Steps
              </h2>
              <p className="card-subtitle">Current Verification Status</p>
            </div>
            <StatusBadge type="verification" value={effectiveStatus} />
          </div>

          <div
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border-warm)",
              borderRadius: "var(--radius-sm)",
              padding: "16px",
              marginBottom: "16px"
            }}
          >
            <strong style={{ display: "block", marginBottom: "6px" }}>
              Next Steps &amp; Guidance
            </strong>
            <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--text-secondary)" }}>
              {nextStepsGuidance}
            </p>
          </div>

          <div className="timeline" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {timelineSteps.map((step) => (
              <div key={step.label} className={`timeline-step ${step.state}`}>
                <span className="timeline-step-label">{step.label}</span>
                <span className="timeline-step-desc">{step.desc}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Officer Verification Checklist (Suggested Questions) */}
      <section
        className="card"
        style={{ marginTop: "20px", backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-warm)" }}
        aria-labelledby="citizen-verification-checklist-heading"
      >
        <div className="card-header" style={{ marginBottom: "14px" }}>
          <div>
            <h2 id="citizen-verification-checklist-heading" className="card-title">
              Officer Verification Checklist (Suggested Questions)
            </h2>
            <p className="card-subtitle">
              Practical field-verification prompts corresponding to the model inputs. These are verification suggestions only, not assumptions or confirmed barriers.
            </p>
          </div>
          <HelpCircle size={22} color="var(--color-red-700)" aria-hidden="true" />
        </div>

        <div className="citizen-checklist-grid">
          {CITIZEN_VERIFICATION_CHECKLIST.map((item) => (
            <article className="citizen-checklist-card" key={item.title}>
              <h3 className="citizen-checklist-title">{item.title}</h3>
              <p className="citizen-checklist-text">{item.question}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Submitted Administrative Details */}
      {adminInfo && (adminInfo.hasPreviouslyApplied || adminInfo.reportedDifficulty) && (
        <section className="card" style={{ marginTop: "20px" }}>
          <h2 className="card-title" style={{ marginBottom: "12px" }}>
            Submitted Administrative Details
          </h2>
          <div className="citizen-admin-grid">
            <div className="info-kv-item">
              <span className="info-kv-label">Previously Applied</span>
              <span className="info-kv-value">{adminInfo.hasPreviouslyApplied || "unknown"}</span>
            </div>
            <div className="info-kv-item">
              <span className="info-kv-label">Required Documents Available</span>
              <span className="info-kv-value">{adminInfo.requiredDocumentsAvailable || "unknown"}</span>
            </div>
            <div className="info-kv-item">
              <span className="info-kv-label">Visited Government Office</span>
              <span className="info-kv-value">{adminInfo.visitedGovernmentOffice || "unknown"}</span>
            </div>
            <div className="info-kv-item" style={{ gridColumn: "1 / -1" }}>
              <span className="info-kv-label">Reported Administrative Difficulty</span>
              <span className="info-kv-value">{adminInfo.reportedDifficulty || "None recorded"}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
