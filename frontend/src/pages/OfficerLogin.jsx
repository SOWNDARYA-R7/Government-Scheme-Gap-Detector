import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, AlertTriangle } from "lucide-react";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";
import { useAuth } from "../context/useAuth";
import { loginOfficer } from "../services/api";

export default function OfficerLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { startSession } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your administrator-issued Officer ID and password.");
      return;
    }

    setLoading(true);
    try {
      const response = await loginOfficer({
        username: username.trim(),
        password
      });
      setPassword("");
      startSession({
        ...(response?.user || {}),
        role: response?.user?.role || "officer",
        authMode: "verified",
        label: response?.user?.fullName || "Authorised Officer"
      });
      navigate("/officer/dashboard");
    } catch (err) {
      setError(err.message || "Officer sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar />

      <main className="auth-main">
        <section className="auth-info-panel">
          <h2>Authorised Officer Portal</h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Restricted workspace for designated government verification officers. Sign in using the credentials provisioned by your department administrator.
          </p>

          <ul className="auth-checklist">
            <li>Public officer self-registration is disabled for security.</li>
            <li>Review rule-based eligibility checks, ML barrier probabilities, and SHAP feature explanations.</li>
            <li>ML outputs assist review only—final verification decisions require human judgement and mandatory remarks.</li>
          </ul>
        </section>

        <section className="auth-card" aria-labelledby="officer-login-heading">
          <div className="auth-card-header">
            <h1 id="officer-login-heading">Officer Login</h1>
            <p>Sign in with your administrator-provided officer credentials.</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="officer-username" className="form-label">
                Officer ID / Username <span className="form-required">*</span>
              </label>
              <input
                id="officer-username"
                type="text"
                className="form-input"
                placeholder="Enter administrator-issued Officer ID"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="form-field">
              <label htmlFor="officer-password" className="form-label">
                Password <span className="form-required">*</span>
              </label>
              <input
                id="officer-password"
                type="password"
                className="form-input"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Lock size={17} aria-hidden="true" />
              <span>{loading ? "Authenticating..." : "Sign In to Officer Dashboard"}</span>
            </button>
          </form>

          <hr className="auth-divider" />
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", fontSize: "0.9rem" }}>
            <Link to="/">Back to Landing Page</Link>
            <Link to="/citizen/login">Citizen Login</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
