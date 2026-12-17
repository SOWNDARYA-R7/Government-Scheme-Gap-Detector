const Notification = require("../models/Notification");

function buildNotificationCopy({
  type,
  gapStatus,
  administrativeInfo,
  officerRemark = "",
  recommendedNextSteps = ""
}) {
  if (type === "submitted") {
    return {
      title: "Preliminary Application Submitted",
      message:
        "Your details have been submitted for preliminary screening. The final decision will be made after verification by an authorised officer."
    };
  }

  if (type === "verified") {
    if (gapStatus === "eligible_not_receiving") {
      return {
        title: "Preliminary Eligibility Verified — Action Guidance",
        message:
          "Based on the preliminary eligibility assessment, you may qualify for this pension scheme. Please visit your nearest concerned government office with the required supporting documents to apply. Final approval is subject to government verification."
      };
    }

    return {
      title: "Preliminary Screening Verified",
      message:
        "Your preliminary screening has been reviewed by an authorised officer. Please follow the guidance provided below. Final pension sanction remains subject to official government verification."
    };
  }

  if (type === "referred_to_office") {
    return {
      title: "Referred to Concerned Government Office",
      message:
        "Based on the preliminary review, your case has been referred for in-person assistance at your nearest Revenue / Social Welfare / e-Sevai office with required supporting documents. Final approval is subject to official government verification."
    };
  }

  if (type === "additional_info_required") {
    const docsMissing =
      administrativeInfo?.requiredDocumentsAvailable === "no" ||
      administrativeInfo?.unsubmittedDocumentRequested === "yes";
    const docNote = docsMissing
      ? " Please arrange and provide the required supporting documents (age proof, BPL/ration card, bank passbook, and income/destitution declaration)."
      : "";
    return {
      title: "Additional Information Required",
      message:
        `An authorised officer has requested additional information before completing your preliminary screening review.${docNote}`
    };
  }

  if (type === "rejected") {
    return {
      title: "Application Not Approved at Screening Stage",
      message:
        "Your application was not approved at the preliminary screening stage. Please review the officer's recorded reason and recommended next steps below."
    };
  }

  return {
    title: "Application Status Updated",
    message:
      officerRemark ||
      recommendedNextSteps ||
      "Your preliminary welfare screening status has been updated by an authorised officer."
  };
}

async function createApplicationNotification({
  recipientCitizenId,
  recommendationId,
  citizenId,
  type,
  gapStatus = "",
  administrativeInfo = null,
  officerRemark = "",
  recommendedNextSteps = ""
}) {
  if (!recipientCitizenId) return null;

  const copy = buildNotificationCopy({
    type,
    gapStatus,
    administrativeInfo,
    officerRemark,
    recommendedNextSteps
  });

  return Notification.create({
    recipientCitizen: recipientCitizenId,
    recommendation: recommendationId,
    citizen: citizenId,
    type,
    title: copy.title,
    message: copy.message,
    officerRemark: String(officerRemark || "").trim(),
    recommendedNextSteps: String(recommendedNextSteps || "").trim(),
    deliveryChannel: "portal"
  });
}

module.exports = {
  createApplicationNotification,
  buildNotificationCopy
};
