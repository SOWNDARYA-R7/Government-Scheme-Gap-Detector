import { Link } from "react-router-dom";
import { Eye, ShieldCheck } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { maskMobileNumber } from "../../services/api";

function shortId(id) {
  if (!id) return "N/A";
  return id.length > 10 ? `...${id.slice(-8)}` : id;
}

export default function ApplicantTable({
  applications,
  mlResultsByRecId,
  applicationMetaByRecId,
  officerNotesByRecId
}) {
  if (applications.length === 0) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "32px 20px" }}>
        <p style={{ color: "var(--text-muted)", margin: 0 }}>
          No applications match the selected filter or search criteria.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="table-scroll-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Application ID</th>
              <th>Applicant &amp; Scheme</th>
              <th>Age / District</th>
              <th>Mobile (Masked)</th>
              <th>Preliminary Eligibility</th>
              <th>Pension &amp; Gap Status</th>
              <th>Administrative Barrier Risk (ML)</th>
              <th>Verification Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((item) => {
              const meta = applicationMetaByRecId[item._id];
              const persistedMl =
                item.mlPrediction?.prediction !== null &&
                item.mlPrediction?.prediction !== undefined
                  ? item.mlPrediction
                  : null;
              const mlSnap = mlResultsByRecId[item._id]?.result || persistedMl;
              const note = officerNotesByRecId[item._id];
              const effectiveStatus =
                note?.sessionStatus || item.verificationStatus;
              const pensionStatus =
                item.pensionReceiptStatus ||
                item.citizen?.pensionReceiptStatus ||
                "unknown";
              const gapStatus = item.gapStatus || "eligibility_incomplete";
              const maskedMobile = meta?.mobileLast4
                ? `******${meta.mobileLast4}`
                : maskMobileNumber(item.citizen?.mobileNumber);

              return (
                <tr key={item._id}>
                  <td title={item._id}>
                    <strong>{shortId(item._id)}</strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {item.citizen?.citizenCode || "N/A"}
                    </div>
                  </td>
                  <td>
                    <strong>{item.citizen?.fullName || "Unknown"}</strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {item.schemeCode}
                    </div>
                  </td>
                  <td>
                    {item.citizen?.age ?? "N/A"} yrs
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {item.citizen?.district || "N/A"}
                    </div>
                  </td>
                  <td>{maskedMobile}</td>
                  <td>
                    <StatusBadge
                      type="eligibility"
                      value={item.eligibilityStatus}
                    />
                  </td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                      <StatusBadge type="gap" value={gapStatus} />
                      <StatusBadge type="pension" value={pensionStatus} />
                    </div>
                  </td>
                  <td>
                    {mlSnap ? (
                      <div>
                        <strong style={{ fontSize: "0.85rem" }}>
                          {mlSnap.prediction_label}
                        </strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {(Number(mlSnap.barrier_probability) * 100).toFixed(1)}% barrier risk
                        </div>
                      </div>
                    ) : (
                      <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                        Assess in Details
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusBadge type="verification" value={effectiveStatus} />
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <Link
                        to={`/officer/applicants/${item._id}`}
                        className="btn btn-outline btn-sm"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>View Details</span>
                      </Link>
                      <Link
                        to={`/officer/verify/${item._id}`}
                        className="btn btn-primary btn-sm"
                      >
                        <ShieldCheck size={14} aria-hidden="true" />
                        <span>Verify</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card List */}
      <div className="mobile-card-list">
        {applications.map((item) => {
          const meta = applicationMetaByRecId[item._id];
          const persistedMl =
            item.mlPrediction?.prediction !== null &&
            item.mlPrediction?.prediction !== undefined
              ? item.mlPrediction
              : null;
          const mlSnap = mlResultsByRecId[item._id]?.result || persistedMl;
          const note = officerNotesByRecId[item._id];
          const effectiveStatus = note?.sessionStatus || item.verificationStatus;
          const pensionStatus =
            item.pensionReceiptStatus ||
            item.citizen?.pensionReceiptStatus ||
            "unknown";
          const gapStatus = item.gapStatus || "eligibility_incomplete";
          const maskedMobile = meta?.mobileLast4
            ? `******${meta.mobileLast4}`
            : maskMobileNumber(item.citizen?.mobileNumber);

          return (
            <article className="mobile-applicant-card" key={item._id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", alignItems: "flex-start" }}>
                <div>
                  <strong style={{ fontSize: "1.05rem" }}>
                    {item.citizen?.fullName || "Unknown"}
                  </strong>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    {item.citizen?.citizenCode || shortId(item._id)} | {item.schemeCode} | Age:{" "}
                    {item.citizen?.age ?? "N/A"} | {item.citizen?.district || "N/A"}
                  </div>
                </div>
                <StatusBadge type="verification" value={effectiveStatus} />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                <StatusBadge type="gap" value={gapStatus} />
                <StatusBadge type="eligibility" value={item.eligibilityStatus} />
                <StatusBadge type="pension" value={pensionStatus} />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", fontSize: "0.875rem" }}>
                <span>Mobile: {maskedMobile}</span>
                <span>•</span>
                <span>
                  ML Barrier Risk:{" "}
                  {mlSnap
                    ? `${mlSnap.prediction_label} (${(Number(mlSnap.barrier_probability) * 100).toFixed(0)}%)`
                    : "Assess in Details"}
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link
                  to={`/officer/applicants/${item._id}`}
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>View Details</span>
                </Link>
                <Link
                  to={`/officer/verify/${item._id}`}
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>Verify</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
