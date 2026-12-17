import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, PlusCircle, AlertTriangle } from "lucide-react";
import { getRecommendations } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import StatusBadge from "../common/StatusBadge";
import Loading from "../common/Loading";

export default function ApplicationList() {
  const { registerOwnedApplication, officerNotesByRecId } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [referenceInput, setReferenceInput] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await getRecommendations();
        if (!active) return;
        setApplications(data.recommendations || []);
      } catch (err) {
        if (active) setError(err.message || "Unable to fetch your applications.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleTrackExisting = async (event) => {
    event.preventDefault();
    setLookupMessage("");
    const q = referenceInput.trim();
    if (!q) return;

    try {
      const data = await getRecommendations();
      const match = (data.recommendations || []).find(
        (item) =>
          item._id === q ||
          item.citizen?.citizenCode?.toLowerCase() === q.toLowerCase()
      );
      if (!match) {
        setLookupMessage(
          "No application found matching that Citizen Code or Reference ID in your account."
        );
        return;
      }
      registerOwnedApplication(match._id);
      setReferenceInput("");
    } catch (err) {
      setLookupMessage(err.message || "Search failed.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">
            Track preliminary eligibility, pension receipt status, and officer review updates for your applications.
          </p>
        </div>
        <Link to="/citizen/screener" className="btn btn-primary">
          <PlusCircle size={17} aria-hidden="true" />
          <span>New Eligibility Check</span>
        </Link>
      </div>

      <section className="card" style={{ marginBottom: "20px" }}>
        <form
          onSubmit={handleTrackExisting}
          style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}
        >
          <label htmlFor="track-ref" className="form-label" style={{ marginRight: "4px" }}>
            Find Application by Reference Code:
          </label>
          <input
            id="track-ref"
            type="text"
            className="form-input"
            style={{ flex: "1 1 240px", maxWidth: "360px" }}
            placeholder="Enter Citizen Code (CIT-...) or Application ID"
            value={referenceInput}
            onChange={(e) => setReferenceInput(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <Search size={16} aria-hidden="true" />
            <span>Locate</span>
          </button>
        </form>
        {lookupMessage && (
          <p className="field-error" style={{ marginTop: "8px", marginBottom: 0 }}>
            {lookupMessage}
          </p>
        )}
      </section>

      {error && (
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Loading your applications..." />
      ) : applications.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
          <h2 style={{ fontSize: "1.2rem", marginBottom: "8px" }}>
            No Applications Submitted Yet
          </h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "18px" }}>
            Submit a preliminary eligibility screening for yourself or an elderly family member to track it here.
          </p>
          <Link to="/citizen/screener" className="btn btn-primary">
            Check Scheme Eligibility
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {applications.map((item) => {
            const note = officerNotesByRecId[item._id];
            const status = note?.sessionStatus || item.verificationStatus;
            const gap = item.gapStatus || "eligibility_incomplete";
            return (
              <article className="card" key={item._id}>
                <div className="card-header" style={{ marginBottom: "12px" }}>
                  <div>
                    <h2 className="card-title">
                      {item.citizen?.fullName || "Applicant"} ({item.citizen?.age ?? "N/A"} yrs)
                    </h2>
                    <p className="card-subtitle">
                      {item.schemeName} ({item.schemeCode}) | District: {item.citizen?.district || "N/A"} | Citizen Code:{" "}
                      <strong>{item.citizen?.citizenCode || "N/A"}</strong>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <StatusBadge type="gap" value={gap} />
                    <StatusBadge type="verification" value={status} />
                  </div>
                </div>

                {(item.officerRemarks || item.recommendedNextSteps) && (
                  <div
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      border: "1px solid var(--border-warm)",
                      borderRadius: "var(--radius-sm)",
                      padding: "10px 14px",
                      marginBottom: "12px",
                      fontSize: "0.9rem"
                    }}
                  >
                    {item.officerRemarks && (
                      <div>
                        <strong>Officer Remarks:</strong> {item.officerRemarks}
                      </div>
                    )}
                    {item.recommendedNextSteps && (
                      <div style={{ marginTop: "4px" }}>
                        <strong>Next Steps:</strong> {item.recommendedNextSteps}
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    Application ID: {item._id}
                  </span>
                  <Link to={`/citizen/result/${item._id}`} className="btn btn-outline btn-sm">
                    View Full Screening Result
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
