
import { useState } from "react";
import { Users, Brain, ShieldCheck, Activity } from "lucide-react";
import "./App.css";

function App() {
  const [status, setStatus] = useState("Checking...");

  const checkBackend = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/health");
      const data = await response.json();

      setStatus(data.success ? "Connected" : "Connection failed");
    } catch (error) {
      setStatus("Backend unavailable");
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>WelfareWatch</h1>
          <p>Government Scheme Gap Detector</p>
        </div>
        <span className="system-status">
          <Activity size={16} />
          Development Mode
        </span>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <h2>Welfare Inclusion Dashboard</h2>
          <p>
            Identify potentially eligible citizens who may have
            been overlooked by welfare schemes.
          </p>
        </section>

        <section className="stats">
          <div className="stat-card">
            <Users />
            <h3>Citizens</h3>
            <p>0</p>
          </div>

          <div className="stat-card">
            <Brain />
            <h3>AI Recommendations</h3>
            <p>0</p>
          </div>

          <div className="stat-card">
            <ShieldCheck />
            <h3>Verified Cases</h3>
            <p>0</p>
          </div>
        </section>

        <section className="connection">
          <h3>Backend Connection</h3>
          <p>Status: {status}</p>

          <button onClick={checkBackend}>
            Test Backend Connection
          </button>
        </section>
      </main>
    </div>
  );
}

export default App;
