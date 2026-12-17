import { Link } from "react-router-dom";
import {
  ShieldCheck,
  UserCheck,
  ClipboardCheck,
  ArrowRight,
  Users,
  FileSearch
} from "lucide-react";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";
import { useAuth } from "../context/useAuth";

export default function LandingPage() {
  const { session } = useAuth();

  return (
    <div className="landing-page">
      <Navbar />

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div>
            <div className="landing-badge">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Citizen Welfare Eligibility Portal</span>
            </div>

            <h1 className="landing-title">Eligibility Screener</h1>

            <blockquote className="landing-slogan">
              “Technology should not only detect fraud—it should also ensure that no deserving citizen is left behind.”
            </blockquote>

            <p className="landing-lead">
              Check preliminary welfare scheme eligibility for yourself or on behalf of an elderly family member such as your grandmother or grandfather, track your application status, and receive updates after review by an authorised officer.
            </p>

            <div className="landing-cta-group">
              <Link
                to={session?.role === "citizen" ? "/citizen/dashboard" : "/citizen/login"}
                className="btn btn-primary"
              >
                <Users size={18} aria-hidden="true" />
                <span>{session?.role === "citizen" ? "Open Citizen Portal" : "Citizen Login"}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>

              <Link
                to={session?.role === "officer" ? "/officer/dashboard" : "/officer/login"}
                className="btn btn-secondary"
              >
                <UserCheck size={18} aria-hidden="true" />
                <span>{session?.role === "officer" ? "Open Officer Dashboard" : "Officer Login"}</span>
              </Link>
            </div>
          </div>

          <div className="landing-access-card">
            <div className="landing-access-item">
              <h2 style={{ fontSize: "1.1rem", marginBottom: "6px" }}>
                For Citizens &amp; Family Members
              </h2>
              <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: "10px" }}>
                Sign in with your email address and OTP to check preliminary eligibility for senior citizen pension support, submit details for elderly relatives, and follow officer review updates.
              </p>
              <Link to="/citizen/login" className="btn btn-outline btn-sm">
                Proceed to Citizen Login
              </Link>
            </div>

            <div className="landing-access-item">
              <h2 style={{ fontSize: "1.1rem", marginBottom: "6px" }}>
                For Authorised Government Officers
              </h2>
              <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)", marginBottom: "10px" }}>
                Review pending applications, examine rule-based checks alongside ML barrier risk and SHAP explanations, and record human verification decisions.
              </p>
              <Link to="/officer/login" className="btn btn-outline btn-sm">
                Proceed to Officer Login
              </Link>
            </div>

            <div className="alert alert-warning" style={{ marginBottom: 0 }}>
              <FileSearch size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
              <div style={{ fontSize: "0.875rem" }}>
                <strong>Privacy &amp; Screening Notice:</strong> Preliminary screening does not require an Aadhaar number and does not constitute official scheme approval.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-steps-section" aria-labelledby="how-portal-works">
        <h2 id="how-portal-works" style={{ fontSize: "1.35rem", marginBottom: "4px" }}>
          Simple 3-Step Screening Process
        </h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "18px" }}>
          Designed to be clear and accessible for ordinary citizens and senior applicants.
        </p>

        <div className="landing-steps-grid">
          <article className="step-card">
            <span className="step-number">1</span>
            <h3 style={{ fontSize: "1.08rem", marginBottom: "8px" }}>
              Sign In With Email OTP
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.94rem", marginBottom: 0 }}>
              Citizens authenticate using their email address and a 6-digit one-time password sent via Gmail SMTP.
            </p>
          </article>

          <article className="step-card">
            <span className="step-number">2</span>
            <h3 style={{ fontSize: "1.08rem", marginBottom: "8px" }}>
              Submit Preliminary Details
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.94rem", marginBottom: 0 }}>
              Enter details for yourself, your grandmother, your grandfather, or another elderly relative without submitting Aadhaar details.
            </p>
          </article>

          <article className="step-card">
            <span className="step-number">3</span>
            <h3 style={{ fontSize: "1.08rem", marginBottom: "8px" }}>
              Officer Review &amp; Portal Updates
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.94rem", marginBottom: 0 }}>
              An authorised officer reviews every application using rule checks, ML risk indicators, and human judgement before recording a decision.
            </p>
          </article>
        </div>

        <div
          className="card"
          style={{
            marginTop: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-warm)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <ClipboardCheck size={24} color="var(--color-red-700)" aria-hidden="true" />
            <div>
              <strong style={{ display: "block" }}>Need to submit an application for an elderly relative?</strong>
              <span style={{ fontSize: "0.92rem", color: "var(--text-muted)" }}>
                Family members can enter details on behalf of senior citizens inside the Citizen Portal.
              </span>
            </div>
          </div>
          <Link to="/citizen/login" className="btn btn-primary btn-sm">
            Start Preliminary Screening
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
