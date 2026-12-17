import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  AlertTriangle,
  Info,
  Send
} from "lucide-react";
import { updateRecommendationVerification } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import StatusBadge from "../common/StatusBadge";

const DEFAULT_ELIGIBLE_GUIDANCE =
  "Visit your nearest Taluk / VAO / e-Sevai office with Age Proof, Smart Ration / BPL Card, Bank Passbook, and Income/Destitute declaration to submit an official pension application.";

export default function HumanVerification({ recommendation, onUpdated }) {
  const { officerNotesByRecId, saveOfficerNote } = useAuth();
  const existingNote = officerNotesByRecId[recommendation._id];

  const [remark, setRemark] = useState(
    existingNote?.remark || recommendation.officerRemarks || ""
  );
  const [nextSteps, setNextSteps] = useState(
    recommendation.recommendedNextSteps || ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const effectiveStatus =
    existingNote?.sessionStatus || recommendation.verificationStatus;

  const handleDecision = async (action) => {
    setError("");
    setSuccess("");

    if (!remark.trim()) {
      setError(
        "Officer verification remark is required before recording a decision."
      );
      return;
    }

    const statusMap = {
      approve: "verified",
      reject: "rejected",
      more_info: "additional_info_required",
      refer: "referred_to_office"
    };

    const apiStatus = statusMap[action];
    if (!apiStatus) return;

    setSubmitting(true);
    try {
      const response = await updateRecommendationVerification(
        recommendation._id,
        apiStatus,
        remark.trim(),
        nextSteps.trim()
      );
      saveOfficerNote(recommendation._id, {
        sessionStatus: apiStatus,
        remark: remark.trim()
      });
      setSuccess(
        response.message || `Application marked as ${apiStatus.replace(/_/g, " ")}.`
      );
      if (onUpdated && response.recommendation) {
        onUpdated(response.recommendation);
      }
    } catch (err) {
      setError(err.message || "Unable to submit verification decision.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card" aria-labelledby="human-verification-heading">
      <div className="card-header">
        <div>
          <h2 id="human-verification-heading" className="card-title">
            Human Verification &amp; Citizen Guidance
          </h2>
          <p className="card-subtitle">
            ML predictions support review only—final decisions require authorised officer verification.
          </p>
        </div>
        <StatusBadge type="verification" value={effectiveStatus} />
      </div>

      <div className="alert alert-info" style={{ marginBottom: "16px" }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
        <span style={{ fontSize: "0.875rem" }}>
          Review rule-based eligibility checks, pension receipt status, administrative history, ML barrier risk, and SHAP explanations before recording your decision and guidance.
        </span>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{success}</span>
        </div>
      )}

      <div className="form-field" style={{ marginBottom: "14px" }}>
        <label htmlFor="verification-remark" className="form-label">
          Officer Verification Remark <span className="form-required">*</span>
        </label>
        <textarea
          id="verification-remark"
          className="form-textarea"
          placeholder="Enter verification findings, missing documents, or rejection reason..."
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>

      <div className="form-field">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <label htmlFor="recommended-next-steps" className="form-label">
            Recommended Next Steps for Citizen
          </label>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ minHeight: "28px", padding: "2px 10px", fontSize: "0.78rem" }}
            onClick={() => setNextSteps(DEFAULT_ELIGIBLE_GUIDANCE)}
          >
            Insert Office Application Guidance
          </button>
        </div>
        <textarea
          id="recommended-next-steps"
          className="form-textarea"
          placeholder="Guidance for citizen (e.g. documents to carry, nearest VAO / Taluk / e-Sevai office to visit)..."
          value={nextSteps}
          onChange={(e) => setNextSteps(e.target.value)}
        />
      </div>

      <div className="verification-actions">
        <button
          type="button"
          className="btn btn-success"
          disabled={submitting}
          onClick={() => handleDecision("approve")}
        >
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>{submitting ? "Saving..." : "Mark Verified"}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={submitting}
          onClick={() => handleDecision("refer")}
        >
          <Send size={17} aria-hidden="true" />
          <span>{submitting ? "Saving..." : "Refer to Office"}</span>
        </button>

        <button
          type="button"
          className="btn btn-outline"
          disabled={submitting}
          onClick={() => handleDecision("more_info")}
        >
          <HelpCircle size={17} aria-hidden="true" />
          <span>{submitting ? "Saving..." : "Request More Info"}</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          disabled={submitting}
          onClick={() => handleDecision("reject")}
        >
          <XCircle size={17} aria-hidden="true" />
          <span>{submitting ? "Saving..." : "Reject"}</span>
        </button>
      </div>

      {(recommendation.auditTrail || []).length > 0 && (
        <div style={{ marginTop: "20px", borderTop: "1px solid var(--border-color)", paddingTop: "14px" }}>
          <h3 style={{ fontSize: "0.95rem", marginBottom: "10px" }}>
            Previous Verification History (Audit Trail)
          </h3>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
            {recommendation.auditTrail.map((entry, idx) => (
              <li
                key={idx}
                style={{
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "#f9fafb",
                  border: "1px solid var(--border-color)",
                  fontSize: "0.85rem"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                  <strong style={{ textTransform: "capitalize" }}>
                    {entry.previousStatus ? `${entry.previousStatus.replace(/_/g, " ")} → ` : ""}
                    {entry.status?.replace(/_/g, " ")}
                    {entry.officerName ? ` (${entry.officerName})` : ""}
                  </strong>
                  <span style={{ color: "var(--text-muted)" }}>
                    {entry.updatedAt ? new Date(entry.updatedAt).toLocaleString() : ""}
                  </span>
                </div>
                {entry.remark && (
                  <div style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
                    <strong>Remark:</strong> {entry.remark}
                  </div>
                )}
                {entry.recommendedNextSteps && (
                  <div style={{ color: "var(--text-secondary)", marginTop: "2px" }}>
                    <strong>Next Steps:</strong> {entry.recommendedNextSteps}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
