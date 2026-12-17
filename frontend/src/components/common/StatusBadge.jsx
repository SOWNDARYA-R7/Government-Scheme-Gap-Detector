import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Send
} from "lucide-react";

const VERIFICATION_MAP = {
  pending: {
    label: "Pending Review",
    className: "pending",
    Icon: Clock
  },
  verified: {
    label: "Verified",
    className: "verified",
    Icon: CheckCircle2
  },
  rejected: {
    label: "Rejected",
    className: "rejected",
    Icon: XCircle
  },
  additional_info_required: {
    label: "Additional Info Required",
    className: "info-required",
    Icon: AlertTriangle
  },
  referred_to_office: {
    label: "Referred to Office",
    className: "info-required",
    Icon: Send
  }
};

const ELIGIBILITY_MAP = {
  eligible: {
    label: "Preliminary: Eligible",
    className: "verified",
    Icon: CheckCircle2
  },
  potentially_eligible: {
    label: "Preliminary: Eligible",
    className: "verified",
    Icon: CheckCircle2
  },
  not_eligible: {
    label: "Preliminary: Not Eligible",
    className: "rejected",
    Icon: XCircle
  },
  does_not_meet_known_criteria: {
    label: "Preliminary: Not Eligible",
    className: "rejected",
    Icon: XCircle
  },
  more_information_required: {
    label: "More Information Required",
    className: "pending",
    Icon: HelpCircle
  },
  needs_verification: {
    label: "More Information Required",
    className: "pending",
    Icon: HelpCircle
  },
  manual_verification_required: {
    label: "Manual Verification Required",
    className: "info-required",
    Icon: AlertTriangle
  }
};

const PENSION_MAP = {
  receiving: {
    label: "Receiving Pension",
    className: "verified",
    Icon: CheckCircle2
  },
  not_receiving: {
    label: "Not Receiving Pension",
    className: "rejected",
    Icon: AlertTriangle
  },
  unknown: {
    label: "Pension Status Unknown",
    className: "neutral",
    Icon: HelpCircle
  }
};

const GAP_MAP = {
  eligible_not_receiving: {
    label: "Eligible but Not Receiving Pension",
    className: "rejected",
    Icon: AlertTriangle
  },
  eligible_receiving: {
    label: "Eligible & Receiving Pension",
    className: "verified",
    Icon: CheckCircle2
  },
  eligible_pension_unknown: {
    label: "Eligible — Pension Status Unknown",
    className: "pending",
    Icon: HelpCircle
  },
  not_eligible: {
    label: "Not Eligible",
    className: "neutral",
    Icon: XCircle
  },
  eligibility_incomplete: {
    label: "Eligibility Incomplete",
    className: "info-required",
    Icon: Clock
  }
};

const CHECK_MAP = {
  pass: { label: "Met", className: "verified", Icon: CheckCircle2 },
  fail: { label: "Not Met", className: "rejected", Icon: XCircle },
  unknown: { label: "Not Confirmed", className: "pending", Icon: HelpCircle }
};

export default function StatusBadge({ type = "verification", value }) {
  const map =
    type === "eligibility"
      ? ELIGIBILITY_MAP
      : type === "pension"
        ? PENSION_MAP
        : type === "gap"
          ? GAP_MAP
          : type === "check"
            ? CHECK_MAP
            : VERIFICATION_MAP;

  const config = map[value] || {
    label: value || "Submitted",
    className: "neutral",
    Icon: HelpCircle
  };

  const Icon = config.Icon;

  return (
    <span className={`status-badge ${config.className}`}>
      <Icon size={14} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
