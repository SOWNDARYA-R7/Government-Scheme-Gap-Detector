import EligibilityForm from "../components/citizen/EligibilityForm";

export default function EligibilityPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Preliminary Eligibility Screener</h1>
          <p className="page-subtitle">
            Enter applicant details for yourself or on behalf of an elderly family member to check preliminary scheme eligibility.
          </p>
        </div>
      </div>

      <EligibilityForm />
    </div>
  );
}
