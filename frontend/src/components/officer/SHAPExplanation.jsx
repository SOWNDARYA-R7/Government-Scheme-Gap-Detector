import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  CheckCircle2
} from "lucide-react";

const LIVING_LABELS = {
  "1.0": "Living alone",
  "2.0": "With spouse and/or others",
  "3.0": "With children and others",
  "4.0": "With spouse and children",
  "5.0": "With others only"
};

const RESIDENCE_LABELS = {
  "1.0": "Rural",
  "2.0": "Urban"
};

const YES_NO_LABELS = {
  "1.0": "Yes",
  "2.0": "No",
  "Not recorded": "Not recorded"
};

const FEATURE_META = {
  numeric__dm005: {
    name: "Applicant Age",
    group: "age",
    question: "Verify the citizen's date of birth and official age proof document."
  },
  numeric__mpce_amount: {
    name: "Monthly Consumption Expenditure (MPCE)",
    group: "mpce",
    question:
      "Confirm the reported monthly household expenditure and whether the household holds an official BPL or Ration card."
  },
  "categorical__residence_1.0": {
    name: "Residence Area (Rural)",
    group: "residence",
    categoryCode: "1.0",
    categoryLabel: "Rural",
    question: "Verify permanent residence details (village/panchayat or rural address)."
  },
  "categorical__residence_2.0": {
    name: "Residence Area (Urban)",
    group: "residence",
    categoryCode: "2.0",
    categoryLabel: "Urban",
    question: "Verify permanent residence details (municipality/corporation or urban ward address)."
  },
  "categorical__we001_1.0": {
    name: "Lifetime Work History (Worked 3+ Months)",
    group: "we001",
    categoryCode: "1.0",
    categoryLabel: "Yes",
    question: "Confirm past employment history and whether any employment pension is received."
  },
  "categorical__we001_2.0": {
    name: "Lifetime Work History (Did Not Work 3+ Months)",
    group: "we001",
    categoryCode: "2.0",
    categoryLabel: "No",
    question: "Confirm past employment history and current sources of livelihood."
  },
  "categorical__we004_1.0": {
    name: "Current Employment (Currently Working)",
    group: "we004",
    categoryCode: "1.0",
    categoryLabel: "Yes",
    question: "Confirm whether the citizen is currently employed or earning regular wages."
  },
  "categorical__we004_2.0": {
    name: "Current Employment (Not Currently Working)",
    group: "we004",
    categoryCode: "2.0",
    categoryLabel: "No",
    question: "Confirm whether the citizen has any current source of income or financial support."
  },
  "categorical__we004_Not recorded": {
    name: "Current Employment (Not Recorded)",
    group: "we004",
    categoryCode: "Not recorded",
    categoryLabel: "Not recorded",
    question: "Confirm the citizen's current employment status during verification."
  },
  "categorical__living_arrangements_1.0": {
    name: "Living Arrangement (Living Alone)",
    group: "living",
    categoryCode: "1.0",
    categoryLabel: "Living alone",
    question: "Who currently supports the citizen financially, and do any relatives assist them?"
  },
  "categorical__living_arrangements_2.0": {
    name: "Living Arrangement (With Spouse and/or Others)",
    group: "living",
    categoryCode: "2.0",
    categoryLabel: "With spouse and/or others",
    question: "Who currently supports the citizen financially in the household?"
  },
  "categorical__living_arrangements_3.0": {
    name: "Living Arrangement (With Children and Others)",
    group: "living",
    categoryCode: "3.0",
    categoryLabel: "With children and others",
    question: "Are adult children or household members actually providing financial support?"
  },
  "categorical__living_arrangements_4.0": {
    name: "Living Arrangement (With Spouse and Children)",
    group: "living",
    categoryCode: "4.0",
    categoryLabel: "With spouse and children",
    question: "Who currently supports the citizen financially, and are adult relatives able to assist?"
  },
  "categorical__living_arrangements_5.0": {
    name: "Living Arrangement (With Others Only)",
    group: "living",
    categoryCode: "5.0",
    categoryLabel: "With others only",
    question: "Who currently supports the citizen financially in this living arrangement?"
  }
};

function formatActualValue(featureKey, meta, featureValues) {
  if (!featureValues) return "Not available in this view";

  if (meta?.group === "age") {
    const age = featureValues.age;
    return age !== undefined && age !== null && age !== ""
      ? `${age} years`
      : "Not available";
  }

  if (meta?.group === "mpce") {
    const mpce = featureValues.mpce_amount;
    return mpce !== undefined && mpce !== null && mpce !== ""
      ? `₹${Number(mpce).toLocaleString("en-IN")} per month`
      : "Not available";
  }

  if (meta?.group === "residence") {
    const raw = String(featureValues.residence || "");
    if (!raw) return "Not available";
    const actualLabel = RESIDENCE_LABELS[raw] || raw;
    return raw === meta.categoryCode
      ? `${actualLabel} (Selected)`
      : `${actualLabel} (${meta.categoryLabel} not selected)`;
  }

  if (meta?.group === "we001") {
    const raw = String(featureValues.we001 || "");
    if (!raw) return "Not available";
    const actualLabel = YES_NO_LABELS[raw] || raw;
    return raw === meta.categoryCode
      ? `${actualLabel} (Selected)`
      : `${actualLabel} (${meta.categoryLabel} not selected)`;
  }

  if (meta?.group === "we004") {
    const raw = String(featureValues.we004 || "");
    if (!raw) return "Not available";
    const actualLabel = YES_NO_LABELS[raw] || raw;
    return raw === meta.categoryCode
      ? `${actualLabel} (Selected)`
      : `${actualLabel} (${meta.categoryLabel} not selected)`;
  }

  if (meta?.group === "living") {
    const raw = String(featureValues.living_arrangements || "");
    if (!raw) return "Not available";
    const actualLabel = LIVING_LABELS[raw] || raw;
    return raw === meta.categoryCode
      ? `${actualLabel} (Selected)`
      : `${actualLabel} (${meta.categoryLabel} not selected)`;
  }

  return "Not available";
}

function getRelativeInfluence(absValue, maxAbs) {
  const ratio = maxAbs > 0 ? absValue / maxAbs : 0;
  if (ratio >= 0.6) return { label: "Higher model influence", level: "high" };
  if (ratio >= 0.25) return { label: "Moderate model influence", level: "moderate" };
  return { label: "Lower model influence", level: "low" };
}

function buildPlainInfluenceText(meta, actualValue, isBarrierPush) {
  const directionText = isBarrierPush
    ? "towards Administrative Barrier Indicated"
    : "towards Pension Received Indicated";

  if (!meta) {
    return `Compared with the LASI survey reference records, this feature shifted the model prediction ${directionText}.`;
  }

  const hasSelectedNote = actualValue && actualValue.includes("not selected");
  if (hasSelectedNote) {
    return `Because the applicant's recorded profile did not match this survey category (${actualValue}), the model adjusted its score ${directionText} relative to the survey reference average.`;
  }

  return `With this recorded value (${actualValue}), this feature shifted the ML model's score ${directionText} compared with the LASI survey reference group.`;
}

function FactorCard({ item, maxAbs, featureValues, direction }) {
  const val = Number(item.shap_value);
  const isBarrierPush = direction === "barrier";
  const meta = FEATURE_META[item.feature];
  const featureName = meta?.name || item.feature;
  const actualValue = formatActualValue(item.feature, meta, featureValues);
  const influence = getRelativeInfluence(Math.abs(val), maxAbs);
  const explanationText = buildPlainInfluenceText(meta, actualValue, isBarrierPush);
  const verificationQuestion =
    meta?.question || "Confirm this applicant detail using supporting documents.";

  return (
    <article
      className={`shap-factor-card ${isBarrierPush ? "barrier" : "received"}`}
    >
      <div className="shap-factor-top">
        <div>
          <h4 className="shap-factor-name">{featureName}</h4>
          <div className="shap-factor-actual">
            <strong>Actual Value:</strong> {actualValue}
          </div>
        </div>

        <span className={`shap-influence-pill ${influence.level}`}>
          {influence.label}
        </span>
      </div>

      <p className="shap-factor-explain">{explanationText}</p>

      <div className="shap-question-box">
        <HelpCircle size={15} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
        <span>
          <strong>Suggested Verification:</strong> {verificationQuestion}
        </span>
      </div>
    </article>
  );
}

export default function SHAPExplanation({ explanation, featureValues = null }) {
  const [showAllBarrier, setShowAllBarrier] = useState(false);
  const [showAllReceived, setShowAllReceived] = useState(false);
  const [showTechnical, setShowTechnical] = useState(false);

  if (!explanation) return null;

  const validItems = [...(explanation.contributions || [])]
    .filter((item) => Number.isFinite(Number(item.shap_value)))
    .sort((a, b) => Math.abs(Number(b.shap_value)) - Math.abs(Number(a.shap_value)));

  const maxAbs = Math.max(
    ...validItems.map((item) => Math.abs(Number(item.shap_value))),
    0.0001
  );

  const barrierFactors = validItems.filter((item) => Number(item.shap_value) > 0);
  const receivedFactors = validItems.filter((item) => Number(item.shap_value) < 0);

  const visibleBarrier = showAllBarrier
    ? barrierFactors
    : barrierFactors.slice(0, 3);
  const visibleReceived = showAllReceived
    ? receivedFactors
    : receivedFactors.slice(0, 3);

  const isBarrierPredicted =
    explanation.predicted_category === "Administrative Barrier";
  const officerPredictionTitle = isBarrierPredicted
    ? "Administrative Barrier Indicated"
    : "Pension Received Indicated";
  const officerPredictionSummary = isBarrierPredicted
    ? "Based on LASI survey patterns, this applicant's demographic and household profile resembles seniors who reported facing administrative barriers to receiving a pension."
    : "Based on LASI survey patterns, this applicant's demographic and household profile resembles seniors who reported receiving a pension.";

  // Deduplicated practical verification checklist for top contributing groups
  const checklistQuestions = [];
  const seenGroups = new Set();
  for (const item of validItems) {
    const meta = FEATURE_META[item.feature];
    if (meta && !seenGroups.has(meta.group)) {
      seenGroups.add(meta.group);
      checklistQuestions.push({
        group: meta.group,
        label: meta.name.split(" (")[0],
        question: meta.question
      });
    }
  }

  return (
    <div className="shap-plain-wrapper">
      {/* 1. Officer-Friendly Prediction Summary */}
      <div
        className={`shap-summary-banner ${
          isBarrierPredicted ? "barrier" : "received"
        }`}
      >
        <div className="shap-summary-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {isBarrierPredicted ? (
              <AlertTriangle size={20} color="var(--color-red-700)" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={20} color="var(--color-green-700)" aria-hidden="true" />
            )}
            <h3 style={{ margin: 0, fontSize: "1.08rem" }}>
              Model Prediction: {officerPredictionTitle}
            </h3>
          </div>
          <span
            className={`status-badge ${
              isBarrierPredicted ? "rejected" : "verified"
            }`}
          >
            {officerPredictionTitle}
          </span>
        </div>

        <p style={{ margin: "8px 0 10px", fontSize: "0.94rem", color: "var(--text-secondary)" }}>
          {officerPredictionSummary}
        </p>

        <div className="alert alert-warning" style={{ marginBottom: 0 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
          <span style={{ fontSize: "0.875rem" }}>
            <strong>Important Notice:</strong> This is an ML model prediction based on survey comparisons, <strong>not</strong> a confirmed fact, legal scheme eligibility decision, or actual rejection reason.
          </span>
        </div>
      </div>

      {/* 2. Two Grouped Plain-Language Sections */}
      <div className="shap-sections-grid">
        {/* Section A */}
        <section
          className="shap-group-panel"
          aria-labelledby="shap-barrier-heading"
        >
          <div className="shap-group-header barrier">
            <h4 id="shap-barrier-heading" style={{ margin: 0, fontSize: "1rem" }}>
              A. Factors Pushing Prediction Towards Administrative Barrier
            </h4>
            <span className="status-badge rejected">
              {barrierFactors.length} factor{barrierFactors.length === 1 ? "" : "s"}
            </span>
          </div>

          {visibleBarrier.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: 0 }}>
              No factors in this profile pushed the model towards Administrative Barrier.
            </p>
          ) : (
            <div className="shap-cards-stack">
              {visibleBarrier.map((item) => (
                <FactorCard
                  key={item.feature}
                  item={item}
                  maxAbs={maxAbs}
                  featureValues={featureValues}
                  direction="barrier"
                />
              ))}
            </div>
          )}

          {barrierFactors.length > 3 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: "10px" }}
              onClick={() => setShowAllBarrier((v) => !v)}
            >
              {showAllBarrier
                ? "Show top 3 factors"
                : `Show all factors (${barrierFactors.length})`}
            </button>
          )}
        </section>

        {/* Section B */}
        <section
          className="shap-group-panel"
          aria-labelledby="shap-received-heading"
        >
          <div className="shap-group-header received">
            <h4 id="shap-received-heading" style={{ margin: 0, fontSize: "1rem" }}>
              B. Factors Pushing Prediction Towards Pension Received
            </h4>
            <span className="status-badge verified">
              {receivedFactors.length} factor{receivedFactors.length === 1 ? "" : "s"}
            </span>
          </div>

          {visibleReceived.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: 0 }}>
              No factors in this profile pushed the model towards Pension Received.
            </p>
          ) : (
            <div className="shap-cards-stack">
              {visibleReceived.map((item) => (
                <FactorCard
                  key={item.feature}
                  item={item}
                  maxAbs={maxAbs}
                  featureValues={featureValues}
                  direction="received"
                />
              ))}
            </div>
          )}

          {receivedFactors.length > 3 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: "10px" }}
              onClick={() => setShowAllReceived((v) => !v)}
            >
              {showAllReceived
                ? "Show top 3 factors"
                : `Show all factors (${receivedFactors.length})`}
            </button>
          )}
        </section>
      </div>

      {/* 3. Practical Officer Verification Checklist */}
      {checklistQuestions.length > 0 && (
        <section
          className="shap-checklist-panel"
          aria-labelledby="officer-verification-prompts"
        >
          <h4 id="officer-verification-prompts" style={{ margin: "0 0 6px", fontSize: "0.98rem" }}>
            Officer Verification Checklist (Suggested Questions)
          </h4>
          <p style={{ margin: "0 0 10px", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Practical field-verification prompts corresponding to the model inputs. These are verification suggestions only, not assumptions or confirmed barriers.
          </p>
          <ul className="shap-checklist-list">
            {checklistQuestions.map((entry) => (
              <li key={entry.group}>
                <strong>{entry.label}:</strong> {entry.question}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 4. Expandable Technical Model Details */}
      <div className="shap-tech-details">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          aria-expanded={showTechnical}
          onClick={() => setShowTechnical((prev) => !prev)}
        >
          {showTechnical ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
          <span>Technical Model Details</span>
        </button>

        {showTechnical && (
          <div className="shap-tech-body">
            <p style={{ fontSize: "0.875rem", marginBottom: "8px" }}>
              <strong>Explanation Method:</strong> {explanation.explanation_type} (Logistic Regression log-odds space relative to representative LASI survey background records)
            </p>
            <p style={{ fontSize: "0.875rem", marginBottom: "8px" }}>
              <strong>Model Base Value (Log-Odds):</strong> {explanation.base_value}
            </p>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "12px" }}>
              <strong>Relative Influence Scale:</strong> Calculated per applicant relative to the largest absolute SHAP value (<code>|SHAP| / max(|SHAP|)</code>): Higher (&ge; 0.60), Moderate (0.25–0.59), Lower (&lt; 0.25). Values represent model log-odds contributions, not percentages or causal effects.
            </p>

            <div className="table-scroll-container">
              <table className="data-table" style={{ minWidth: "520px" }}>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Raw Feature Code</th>
                    <th>Raw SHAP Value</th>
                    <th>Model Direction</th>
                  </tr>
                </thead>
                <tbody>
                  {validItems.map((item) => {
                    const val = Number(item.shap_value);
                    const meta = FEATURE_META[item.feature];
                    return (
                      <tr key={item.feature}>
                        <td>{meta?.name || item.feature}</td>
                        <td>
                          <code>{item.feature}</code>
                        </td>
                        <td>
                          <strong>
                            {val >= 0 ? "+" : ""}
                            {val.toFixed(4)}
                          </strong>
                        </td>
                        <td>
                          {val >= 0
                            ? "Towards Administrative Barrier (+)"
                            : "Towards Pension Received (−)"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "10px", marginBottom: 0 }}>
              {explanation.interpretation} {explanation.warning}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
