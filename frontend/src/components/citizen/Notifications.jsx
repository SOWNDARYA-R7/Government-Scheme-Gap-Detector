import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCircle2, XCircle, AlertTriangle, Clock, Info, Check, Send } from "lucide-react";
import { getNotifications, markNotificationRead } from "../../services/api";
import StatusBadge from "../common/StatusBadge";
import Loading from "../common/Loading";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getNotifications()
      .then((data) => {
        if (active) {
          setNotifications(data.notifications || []);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load notifications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const res = await markNotificationRead(id);
      const updated = res.notification;
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: updated?.readAt } : n))
      );
    } catch (err) {
      setError(err.message || "Unable to mark notification as read.");
    }
  };

  const renderStyleForType = (type) => {
    if (type === "verified") {
      return { alertClass: "alert-success", Icon: CheckCircle2, badge: "verified" };
    }
    if (type === "rejected") {
      return { alertClass: "alert-error", Icon: XCircle, badge: "rejected" };
    }
    if (type === "additional_info_required") {
      return { alertClass: "alert-info", Icon: AlertTriangle, badge: "additional_info_required" };
    }
    if (type === "referred_to_office") {
      return { alertClass: "alert-info", Icon: Send, badge: "referred_to_office" };
    }
    return { alertClass: "alert-warning", Icon: Clock, badge: "pending" };
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications &amp; Officer Guidance</h1>
          <p className="page-subtitle">
            Official screening status updates and next-step guidance from authorised officers.
          </p>
        </div>
      </div>

      <div className="alert alert-info" role="note">
        <Info size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
        <span>
          Portal notifications are stored persistently for your citizen account. Final pension sanction is always subject to official government verification.
        </span>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Loading message="Checking for officer updates..." />
      ) : notifications.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
          <Bell size={28} color="var(--color-red-700)" style={{ marginBottom: "10px" }} />
          <h2 style={{ fontSize: "1.15rem", marginBottom: "8px" }}>No Notifications Yet</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "18px" }}>
            Submit a preliminary eligibility application to receive submission and officer verification updates here.
          </p>
          <Link to="/citizen/applications" className="btn btn-outline">
            Go to My Applications
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {notifications.map((item) => {
            const style = renderStyleForType(item.type);
            const Icon = style.Icon;
            const recId = item.recommendation?._id || item.recommendation;

            return (
              <article
                className="card"
                key={item._id}
                style={{
                  borderLeft: item.isRead ? undefined : "4px solid var(--color-red-700)"
                }}
              >
                <div className="card-header" style={{ marginBottom: "12px" }}>
                  <div>
                    <h2 className="card-title">
                      {item.title} — {item.citizen?.fullName || "Applicant"}
                    </h2>
                    <p className="card-subtitle">
                      Citizen Code: {item.citizen?.citizenCode || "N/A"} |{" "}
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : ""}
                    </p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    {!item.isRead && (
                      <span className="status-badge pending">Unread</span>
                    )}
                    <StatusBadge type="verification" value={style.badge} />
                  </div>
                </div>

                <div
                  className={`alert ${style.alertClass}`}
                  style={{
                    marginBottom:
                      item.officerRemark || item.recommendedNextSteps ? "10px" : 0
                  }}
                >
                  <Icon size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
                  <span>{item.message}</span>
                </div>

                {item.officerRemark && (
                  <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: "6px" }}>
                    <strong>Officer Remark:</strong> {item.officerRemark}
                  </p>
                )}

                {item.recommendedNextSteps && (
                  <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: "10px" }}>
                    <strong>Recommended Next Steps:</strong> {item.recommendedNextSteps}
                  </p>
                )}

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
                  {recId && (
                    <Link to={`/citizen/result/${recId}`} className="btn btn-outline btn-sm">
                      Open Application Details
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleMarkRead(item._id)}
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Mark as Read</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
