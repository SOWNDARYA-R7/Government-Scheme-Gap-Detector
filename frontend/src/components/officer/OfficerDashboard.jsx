import { useEffect, useMemo, useState, useCallback } from "react";
import { RefreshCw, Search, AlertTriangle, ArrowRight } from "lucide-react";
import { getRecommendations, getCitizens } from "../../services/api";
import { useAuth } from "../../context/useAuth";
import ApplicantTable from "./ApplicantTable";
import Loading from "../common/Loading";

function normalizeEligibility(status) {
  if (status === "potentially_eligible") return "eligible";
  if (status === "does_not_meet_known_criteria") return "not_eligible";
  if (status === "needs_verification") return "more_information_required";
  return status || "more_information_required";
}

function deriveGap(rec) {
  if (rec.gapStatus) return rec.gapStatus;
  const elig = normalizeEligibility(rec.eligibilityStatus);
  const receipt = rec.pensionReceiptStatus || rec.citizen?.pensionReceiptStatus || "unknown";
  if (elig === "not_eligible") return "not_eligible";
  if (elig !== "eligible") return "eligibility_incomplete";
  if (receipt === "not_receiving") return "eligible_not_receiving";
  if (receipt === "receiving") return "eligible_receiving";
  return "eligible_pension_unknown";
}

export default function OfficerDashboard({ managementMode = false }) {
  const {
    mlResultsByRecId,
    applicationMetaByRecId,
    officerNotesByRecId
  } = useAuth();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [eligibilityFilter, setEligibilityFilter] = useState("all");
  const [pensionFilter, setPensionFilter] = useState("all");
  const [gapFilter, setGapFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [barrierFilter, setBarrierFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchApplications = useCallback(async () => {
    const [recData, citData] = await Promise.all([
      getRecommendations(),
      getCitizens()
    ]);
    const citizenMap = new Map(
      (citData.citizens || []).map((c) => [c._id, c])
    );
    return (recData.recommendations || []).map((rec) => {
      const fullCitizen = rec.citizen?._id
        ? citizenMap.get(rec.citizen._id)
        : null;
      return {
        ...rec,
        citizen: fullCitizen ? { ...fullCitizen, ...rec.citizen } : rec.citizen
      };
    });
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const merged = await fetchApplications();
      setApplications(merged);
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, [fetchApplications]);

  useEffect(() => {
    let active = true;
    fetchApplications()
      .then((merged) => {
        if (active) {
          setApplications(merged);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load applications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchApplications]);

  const districts = useMemo(() => {
    const set = new Set();
    for (const item of applications) {
      const d = item.citizen?.district?.trim();
      if (d) set.add(d);
    }
    return Array.from(set).sort();
  }, [applications]);

  const counts = useMemo(() => {
    const summary = {
      total: applications.length,
      eligible: 0,
      eligibleNotReceiving: 0,
      eligibleReceiving: 0,
      notEligible: 0,
      moreInfoRequired: 0,
      barrierCases: 0,
      pending: 0
    };
    for (const item of applications) {
      const elig = normalizeEligibility(item.eligibilityStatus);
      const gap = deriveGap(item);
      const mlSnap =
        mlResultsByRecId[item._id]?.result ||
        (item.mlPrediction?.prediction !== null &&
        item.mlPrediction?.prediction !== undefined
          ? item.mlPrediction
          : null);
      const effectiveVerif =
        officerNotesByRecId[item._id]?.sessionStatus || item.verificationStatus;

      if (elig === "eligible") summary.eligible += 1;
      else if (elig === "not_eligible") summary.notEligible += 1;
      else summary.moreInfoRequired += 1;

      if (gap === "eligible_not_receiving") summary.eligibleNotReceiving += 1;
      else if (gap === "eligible_receiving") summary.eligibleReceiving += 1;

      if (mlSnap?.prediction === 1) summary.barrierCases += 1;
      if (effectiveVerif === "pending") summary.pending += 1;
    }
    return summary;
  }, [applications, mlResultsByRecId, officerNotesByRecId]);

  const filteredApplications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return applications.filter((item) => {
      const effectiveVerif =
        officerNotesByRecId[item._id]?.sessionStatus || item.verificationStatus;
      const elig = normalizeEligibility(item.eligibilityStatus);
      const receipt =
        item.pensionReceiptStatus ||
        item.citizen?.pensionReceiptStatus ||
        "unknown";
      const gap = deriveGap(item);
      const mlSnap =
        mlResultsByRecId[item._id]?.result ||
        (item.mlPrediction?.prediction !== null &&
        item.mlPrediction?.prediction !== undefined
          ? item.mlPrediction
          : null);

      if (statusFilter !== "all" && effectiveVerif !== statusFilter) return false;
      if (eligibilityFilter !== "all" && elig !== eligibilityFilter) return false;
      if (pensionFilter !== "all" && receipt !== pensionFilter) return false;
      if (gapFilter !== "all" && gap !== gapFilter) return false;
      if (
        districtFilter !== "all" &&
        String(item.citizen?.district || "").toLowerCase() !==
          districtFilter.toLowerCase()
      ) {
        return false;
      }
      if (barrierFilter !== "all") {
        if (barrierFilter === "barrier" && mlSnap?.prediction !== 1) return false;
        if (barrierFilter === "no_barrier" && mlSnap?.prediction !== 0) return false;
        if (barrierFilter === "unassessed" && mlSnap) return false;
      }

      if (!query) return true;
      const haystack = [
        item._id,
        item.citizen?.citizenCode,
        item.citizen?.fullName,
        item.citizen?.district,
        item.schemeName,
        item.schemeCode
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [
    applications,
    officerNotesByRecId,
    mlResultsByRecId,
    statusFilter,
    eligibilityFilter,
    pensionFilter,
    gapFilter,
    districtFilter,
    barrierFilter,
    searchQuery
  ]);

  const resetFilters = () => {
    setStatusFilter("all");
    setEligibilityFilter("all");
    setPensionFilter("all");
    setGapFilter("all");
    setDistrictFilter("all");
    setBarrierFilter("all");
    setSearchQuery("");
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {managementMode ? "Application Management" : "Officer Dashboard"}
          </h1>
          <p className="page-subtitle">
            Identify citizens who satisfy preliminary pension rules yet report not receiving pension, examine administrative context and SHAP risk indicators, and issue officer guidance.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>{loading ? "Refreshing..." : "Refresh Queue"}</span>
        </button>
      </div>

      {/* Prominent Scheme Gap Focus Banner */}
      <section
        className="card"
        style={{
          marginBottom: "20px",
          borderLeft: "5px solid var(--color-red-700)",
          backgroundColor: "#fffaf9",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap"
        }}
        aria-label="Eligible but Not Receiving Pension priority metric"
      >
        <div>
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              textTransform: "uppercase",
              color: "var(--color-red-800)",
              letterSpacing: "0.05em"
            }}
          >
            Primary Scheme Gap Focus
          </span>
          <h2 style={{ fontSize: "1.35rem", margin: "4px 0" }}>
            Eligible but Not Receiving Pension: {counts.eligibleNotReceiving}
          </h2>
          <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--text-secondary)" }}>
            Citizens satisfying preliminary IGNOAPS / OAP criteria who report not receiving pension (requires officer verification before official scheme guidance).
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            resetFilters();
            setGapFilter("eligible_not_receiving");
          }}
        >
          <span>Filter Eligible Not Receiving</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </section>

      {/* KPI Summary Grid */}
      <section
        className="officer-stats-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))" }}
        aria-label="Application statistics"
      >
        <div className="officer-stat-card">
          <div className="officer-stat-label">Total Applications</div>
          <p className="officer-stat-value">{counts.total}</p>
        </div>
        <div className="officer-stat-card green-accent">
          <div className="officer-stat-label">Eligible Citizens</div>
          <p className="officer-stat-value">{counts.eligible}</p>
        </div>
        <div className="officer-stat-card" style={{ borderTopColor: "var(--color-red-800)", backgroundColor: "var(--color-red-50)" }}>
          <div className="officer-stat-label">Eligible — Not Receiving</div>
          <p className="officer-stat-value">{counts.eligibleNotReceiving}</p>
        </div>
        <div className="officer-stat-card green-accent">
          <div className="officer-stat-label">Already Receiving</div>
          <p className="officer-stat-value">{counts.eligibleReceiving}</p>
        </div>
        <div className="officer-stat-card">
          <div className="officer-stat-label">Not Eligible</div>
          <p className="officer-stat-value">{counts.notEligible}</p>
        </div>
        <div className="officer-stat-card blue-accent">
          <div className="officer-stat-label">More Info / Manual Review</div>
          <p className="officer-stat-value">{counts.moreInfoRequired}</p>
        </div>
        <div className="officer-stat-card yellow-accent">
          <div className="officer-stat-label">Potential Barrier Risk (ML)</div>
          <p className="officer-stat-value">{counts.barrierCases}</p>
        </div>
        <div className="officer-stat-card yellow-accent">
          <div className="officer-stat-label">Pending Verification</div>
          <p className="officer-stat-value">{counts.pending}</p>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Multi-Faceted Filters & Search */}
      <section className="card" style={{ marginBottom: "18px", padding: "16px" }}>
        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
          <div className="form-field">
            <label htmlFor="filter-status" className="form-label" style={{ fontSize: "0.82rem" }}>
              Application Status
            </label>
            <select
              id="filter-status"
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
              <option value="additional_info_required">Additional Info Required</option>
              <option value="referred_to_office">Referred to Office</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-eligibility" className="form-label" style={{ fontSize: "0.82rem" }}>
              Eligibility Result
            </label>
            <select
              id="filter-eligibility"
              className="form-select"
              value={eligibilityFilter}
              onChange={(e) => setEligibilityFilter(e.target.value)}
            >
              <option value="all">All Eligibility</option>
              <option value="eligible">Preliminary: Eligible</option>
              <option value="not_eligible">Preliminary: Not Eligible</option>
              <option value="more_information_required">More Info Required</option>
              <option value="manual_verification_required">Manual Verification</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-pension" className="form-label" style={{ fontSize: "0.82rem" }}>
              Pension Receipt Status
            </label>
            <select
              id="filter-pension"
              className="form-select"
              value={pensionFilter}
              onChange={(e) => setPensionFilter(e.target.value)}
            >
              <option value="all">All Pension Statuses</option>
              <option value="not_receiving">Not Receiving</option>
              <option value="receiving">Receiving</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-gap" className="form-label" style={{ fontSize: "0.82rem" }}>
              Scheme Gap Status
            </label>
            <select
              id="filter-gap"
              className="form-select"
              value={gapFilter}
              onChange={(e) => setGapFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="eligible_not_receiving">Eligible — Not Receiving</option>
              <option value="eligible_receiving">Eligible — Receiving</option>
              <option value="eligible_pension_unknown">Eligible — Pension Unknown</option>
              <option value="not_eligible">Not Eligible</option>
              <option value="eligibility_incomplete">Eligibility Incomplete</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-district" className="form-label" style={{ fontSize: "0.82rem" }}>
              District
            </label>
            <select
              id="filter-district"
              className="form-select"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
            >
              <option value="all">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-barrier" className="form-label" style={{ fontSize: "0.82rem" }}>
              ML Barrier Category
            </label>
            <select
              id="filter-barrier"
              className="form-select"
              value={barrierFilter}
              onChange={(e) => setBarrierFilter(e.target.value)}
            >
              <option value="all">All ML Categories</option>
              <option value="barrier">Administrative Barrier (Class 1)</option>
              <option value="no_barrier">Pension Received Pattern (Class 0)</option>
              <option value="unassessed">Not Yet Assessed</option>
            </select>
          </div>
        </div>

        <div className="officer-toolbar" style={{ marginTop: "12px", marginBottom: 0 }}>
          <div className="search-input-wrap" style={{ position: "relative", flex: "1 1 280px" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)"
              }}
              aria-hidden="true"
            />
            <input
              type="search"
              className="form-input"
              style={{ paddingLeft: "36px" }}
              placeholder="Search name, district, Citizen Code, or Application ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search applications"
            />
          </div>

          <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
            Clear Filters
          </button>
        </div>
      </section>

      {loading ? (
        <Loading message="Loading applications from backend..." />
      ) : (
        <ApplicantTable
          applications={filteredApplications}
          mlResultsByRecId={mlResultsByRecId}
          applicationMetaByRecId={applicationMetaByRecId}
          officerNotesByRecId={officerNotesByRecId}
        />
      )}
    </div>
  );
}
