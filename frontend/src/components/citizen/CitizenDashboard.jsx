import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  FolderSearch,
  Bell,
  Clock,
  ArrowRight,
  Search
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { getRecommendations, getNotifications } from "../../services/api";
import StatusBadge from "../common/StatusBadge";

export default function CitizenDashboard() {
  const { session, registerOwnedApplication, officerNotesByRecId } =
    useAuth();
  const [myApps, setMyApps] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupError, setLookupError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [recData, notifData] = await Promise.all([
          getRecommendations(),
          getNotifications().catch(() => ({ unreadCount: 0 }))
        ]);
        if (!active) return;
        setMyApps(recData.recommendations || []);
        setUnreadNotifications(notifData.unreadCount || 0);
      } catch {
        // Keep dashboard usable even if backend fetch fails
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleLookup = async (event) => {
    event.preventDefault();
    setLookupError("");
    const query = lookupCode.trim();
    if (!query) {
      setLookupError("Please enter your Citizen Code (e.g. CIT-...) or Application ID.");
      return;
    }

    try {
      const data = await getRecommendations();
      const all = data.recommendations || [];
      const match = all.find(
        (item) =>
          item._id === query ||
          item.citizen?.citizenCode?.toLowerCase() === query.toLowerCase()
      );
      if (!match) {
        setLookupError(
          "No application matched that reference code. Please check the code and try again."
        );
        return;
      }
      registerOwnedApplication(match._id);
      navigate(`/citizen/result/${match._id}`);
    } catch (err) {
      setLookupError(err.message || "Unable to look up application status.");
    }
  };

  const reviewedCount =
    unreadNotifications ||
    myApps.filter(
      (app) => app.verificationStatus !== "pending" || officerNotesByRecId[app._id]
    ).length;

  return (
    <div>
      <div className="citizen-welcome-banner">
        <div>
          <h1 className="page-title">Welcome to Your Citizen Portal</h1>
          <p className="page-subtitle">
            {session?.authMode === "verified"
              ? "Your email session is verified. Use the simple steps below to check scheme eligibility or follow your applications."
              : "You are viewing the Citizen Portal in Unauthenticated Backend Mode. You can submit preliminary screenings for yourself or elderly relatives and track results."}
          </p>
        </div>

        <Link to="/citizen/screener" className="btn btn-primary">
          <ClipboardCheck size={18} aria-hidden="true" />
          <span>Check Scheme Eligibility</span>
        </Link>
      </div>

      <section className="citizen-action-grid" aria-label="Citizen portal actions">
        <article className="citizen-action-card primary-highlight">
          <div>
            <div className="citizen-action-icon" style={{ marginBottom: "12px" }}>
              <ClipboardCheck size={22} aria-hidden="true" />
            </div>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "6px" }}>
              Check Scheme Eligibility
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: 0 }}>
              Submit preliminary details for yourself, your grandmother, your grandfather, or another elderly family member. No Aadhaar number is required.
            </p>
          </div>
          <Link to="/citizen/screener" className="btn btn-primary">
            <span>Start Preliminary Screening</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article className="citizen-action-card">
          <div>
            <div className="citizen-action-icon" style={{ marginBottom: "12px" }}>
              <FolderSearch size={22} aria-hidden="true" />
            </div>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "6px" }}>
              My Applications ({loading ? "..." : myApps.length})
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: 0 }}>
              View applications submitted in this session, check your step-by-step status timeline, and open screening results.
            </p>
          </div>
          <Link to="/citizen/applications" className="btn btn-outline">
            <span>View My Applications</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article className="citizen-action-card">
          <div>
            <div className="citizen-action-icon" style={{ marginBottom: "12px" }}>
              <Bell size={22} aria-hidden="true" />
            </div>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "6px" }}>
              Notifications ({loading ? "..." : reviewedCount})
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: 0 }}>
              Read official portal updates after an authorised officer reviews your preliminary screening.
            </p>
          </div>
          <Link to="/citizen/notifications" className="btn btn-outline">
            <span>Open Notifications</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article className="citizen-action-card">
          <div>
            <div className="citizen-action-icon" style={{ marginBottom: "12px" }}>
              <Clock size={22} aria-hidden="true" />
            </div>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "6px" }}>
              Track Application by Reference Code
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "12px" }}>
              Already submitted an application earlier? Enter your Citizen Code (<code>CIT-...</code>) or Application ID to view its current status.
            </p>
            <form onSubmit={handleLookup} style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input
                type="text"
                className="form-input"
                style={{ flex: "1 1 180px" }}
                placeholder="Enter CIT-... or Application ID"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                aria-label="Application reference code"
              />
              <button type="submit" className="btn btn-secondary">
                <Search size={16} aria-hidden="true" />
                <span>Track</span>
              </button>
            </form>
            {lookupError && (
              <p className="field-error" style={{ marginTop: "8px", marginBottom: 0 }}>
                {lookupError}
              </p>
            )}
          </div>
        </article>
      </section>

      {myApps.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Application Status</h2>
              <p className="card-subtitle">
                Latest preliminary screening submitted during this session
              </p>
            </div>
            <Link to="/citizen/applications" className="btn btn-outline btn-sm">
              See All
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              padding: "14px",
              border: "1px solid var(--border-color)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-subtle)"
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: "1.05rem" }}>
                {myApps[0].citizen?.fullName || "Applicant"} — {myApps[0].schemeName}
              </strong>
              <span style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
                Citizen Code: {myApps[0].citizen?.citizenCode || "N/A"} | Application ID: {myApps[0]._id}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <StatusBadge
                type="verification"
                value={
                  officerNotesByRecId[myApps[0]._id]?.sessionStatus ||
                  myApps[0].verificationStatus
                }
              />
              <Link
                to={`/citizen/result/${myApps[0]._id}`}
                className="btn btn-primary btn-sm"
              >
                View Details
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
