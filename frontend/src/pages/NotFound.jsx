import { Link } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

export default function NotFound() {
  return (
    <div className="landing-page">
      <Navbar />
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 20px"
        }}
      >
        <div className="card" style={{ maxWidth: "520px", width: "100%", textAlign: "center" }}>
          <h1 style={{ fontSize: "2rem", color: "var(--color-red-800)", marginBottom: "10px" }}>
            Page Not Found
          </h1>
          <p style={{ color: "var(--text-secondary)", marginBottom: "22px" }}>
            The portal page you requested does not exist or may have moved.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
            <Link to="/" className="btn btn-primary">
              Return to Landing Page
            </Link>
            <Link to="/citizen/login" className="btn btn-outline">
              Citizen Login
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
