import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, KeyRound, AlertTriangle, CheckCircle2 } from "lucide-react";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";
import { useAuth } from "../context/useAuth";
import { requestCitizenOtp, verifyCitizenOtp } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CitizenLogin() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1); // 1 = enter email, 2 = enter OTP
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [emailNotConfigured, setEmailNotConfigured] = useState(false);

  const { startSession } = useAuth();
  const navigate = useNavigate();

  const validateEmail = (value) => {
    const cleaned = value.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleaned)) {
      return "Please enter a valid email address (for example, citizen@example.com).";
    }
    return "";
  };

  const handleRequestOtp = async (event) => {
    event.preventDefault();
    setError("");
    setInfoMessage("");
    setEmailNotConfigured(false);

    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const response = await requestCitizenOtp(email.trim().toLowerCase());
      setStep(2);
      setInfoMessage(
        response?.message ||
          "A 6-digit verification OTP has been sent to your email address (valid for 5 minutes)."
      );
    } catch (err) {
      if (err.status === 503 || err.code === "EMAIL_NOT_CONFIGURED") {
        setEmailNotConfigured(true);
      }
      setError(err.message || "Unable to send verification OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the 6-digit numeric OTP sent to your email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await verifyCitizenOtp(
        email.trim().toLowerCase(),
        otp.trim()
      );
      setOtp("");
      startSession({
        ...(response?.user || {}),
        role: "citizen",
        authMode: "verified",
        label: response?.user?.label || "Verified Citizen"
      });
      navigate("/citizen/dashboard");
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar />

      <main className="auth-main">
        <section className="auth-info-panel">
          <h2>Citizen Portal Access</h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Sign in with your email address to check scheme eligibility for yourself or an elderly family member, view preliminary results, and track officer verification decisions.
          </p>

          <ul className="auth-checklist">
            <li>Simple steps designed for citizens and elderly applicants.</li>
            <li>Submit preliminary details on behalf of a grandmother, grandfather, or relative.</li>
            <li>Aadhaar numbers are never requested during preliminary screening.</li>
            <li>Verification OTPs expire in 5 minutes and are verified securely on the backend.</li>
          </ul>
        </section>

        <section className="auth-card" aria-labelledby="citizen-login-heading">
          <div className="auth-card-header">
            <h1 id="citizen-login-heading">Citizen Login</h1>
            <p>Sign in with your email address and a one-time verification code (OTP).</p>
          </div>

          <div className="auth-step-indicator" aria-label="Login steps">
            <div className={`auth-step-pill ${step === 1 ? "active" : "done"}`}>
              1. Email Address
            </div>
            <div className={`auth-step-pill ${step === 2 ? "active" : ""}`}>
              2. Verify OTP
            </div>
          </div>

          {infoMessage && (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{error}</span>
            </div>
          )}

          {step === 1 ? (
            <form className="auth-form" onSubmit={handleRequestOtp} noValidate>
              <div className="form-field">
                <label htmlFor="citizen-email" className="form-label">
                  Email Address <span className="form-required">*</span>
                </label>
                <input
                  id="citizen-email"
                  type="email"
                  className="form-input"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
                <span className="form-help">
                  A 6-digit verification OTP (valid for 5 minutes) will be sent to this email address.
                </span>
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Mail size={17} aria-hidden="true" />
                <span>{loading ? "Sending OTP..." : "Request Email OTP"}</span>
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleVerifyOtp} noValidate>
              <div className="form-field">
                <label htmlFor="citizen-otp" className="form-label">
                  Enter 6-Digit OTP <span className="form-required">*</span>
                </label>
                <input
                  id="citizen-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="form-input"
                  placeholder="Enter 6-digit OTP from your email"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  autoComplete="one-time-code"
                />
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <KeyRound size={17} aria-hidden="true" />
                  <span>{loading ? "Verifying..." : "Verify OTP & Continue"}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={loading}
                  onClick={() => {
                    setStep(1);
                    setOtp("");
                    setError("");
                    setInfoMessage("");
                  }}
                >
                  Change Email Address
                </button>
              </div>
            </form>
          )}

          {emailNotConfigured && (
            <div className="auth-backend-notice" role="region" aria-label="Email configuration required">
              <h3>Gmail SMTP Credentials Required</h3>
              <p style={{ marginBottom: 0 }}>
                Configure <code>EMAIL_USER</code>, <code>EMAIL_APP_PASSWORD</code>, and <code>EMAIL_FROM</code> in <code>backend/.env</code> to enable real Email OTP delivery.
              </p>
            </div>
          )}

          <hr className="auth-divider" />
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", fontSize: "0.9rem" }}>
            <Link to="/">Back to Landing Page</Link>
            <Link to="/officer/login">Are you an Authorised Officer?</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
