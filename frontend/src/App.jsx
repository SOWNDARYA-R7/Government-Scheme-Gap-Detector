import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

import LandingPage from "./pages/LandingPage";
import CitizenLogin from "./pages/CitizenLogin";
import OfficerLogin from "./pages/OfficerLogin";
import CitizenPortal from "./pages/CitizenPortal";
import EligibilityPage from "./pages/EligibilityPage";
import OfficerPortal from "./pages/OfficerPortal";
import NotFound from "./pages/NotFound";

import CitizenDashboard from "./components/citizen/CitizenDashboard";
import EligibilityResult from "./components/citizen/EligibilityResult";
import ApplicationList from "./components/citizen/ApplicationList";
import Notifications from "./components/citizen/Notifications";

import OfficerDashboard from "./components/officer/OfficerDashboard";
import ApplicantDetails from "./components/officer/ApplicantDetails";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/citizen/login" element={<CitizenLogin />} />
          <Route path="/officer/login" element={<OfficerLogin />} />

          {/* Citizen Portal Routes */}
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRole="citizen">
                <CitizenPortal />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<CitizenDashboard />} />
            <Route path="screener" element={<EligibilityPage />} />
            <Route path="result" element={<EligibilityResult />} />
            <Route path="result/:id" element={<EligibilityResult />} />
            <Route path="applications" element={<ApplicationList />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          {/* Officer Portal Routes */}
          <Route
            path="/officer"
            element={
              <ProtectedRoute allowedRole="officer">
                <OfficerPortal />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<OfficerDashboard />} />
            <Route
              path="applications"
              element={<OfficerDashboard managementMode />}
            />
            <Route path="applicants/:id" element={<ApplicantDetails />} />
            <Route
              path="verify/:id"
              element={<ApplicantDetails verificationFocus />}
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
