/**
 * Appointment Scheduling Agent
 * ------------------------------------------------------------------
 * Part of the autonomous action chain (Loophole #2). Translates a
 * triage/risk outcome into a concrete, actionable appointment
 * suggestion — department, urgency window, and priority level —
 * without requiring the user to ask "what should I do now?".
 *
 * This agent does not call any external booking API (none provided
 * in this hackathon scope) but produces a structured "suggested slot"
 * object that a real booking integration (Practo/1mg/hospital EMR)
 * could consume directly.
 */

const DEPARTMENT_MAP = {
  "Cardiac Emergency": "Cardiology / Emergency Room",
  "Heart Attack": "Cardiology / Emergency Room",
  "Respiratory Emergency": "Pulmonology / Emergency Room",
  "Stroke": "Neurology / Emergency Room",
  "Seizure Disorder": "Neurology / Emergency Room",
  "Anaphylaxis": "Emergency Room",
  Influenza: "General Medicine",
  "Dengue Fever": "General Medicine / Infectious Disease",
  Typhoid: "General Medicine",
  Migraine: "Neurology",
  Pneumonia: "Pulmonology",
  Appendicitis: "General Surgery",
  UTI: "Urology / General Medicine",
  "Hypertensive Crisis": "Cardiology / Emergency Room",
  "Diabetic Episode": "Endocrinology",
  "Allergic Reaction": "Dermatology / Allergy",
  "Disc Problem": "Orthopedics",
  "Gastroenteritis": "Gastroenterology / General Medicine",
  "Jaundice/Hepatitis": "Gastroenterology / Hepatology",
};

class AppointmentAgent {
  constructor() {
    this.name = "AppointmentAgent";
  }

  /**
   * Suggest a routine follow-up appointment based on triage + ML
   * disease predictions (non-emergency path).
   */
  suggestFollowUp({ triageResult, mlPrediction }) {
    const severity = triageResult?.severity || "NORMAL";
    const topCondition = mlPrediction?.predictions?.[0]?.disease || null;
    const department = topCondition && DEPARTMENT_MAP[topCondition]
      ? DEPARTMENT_MAP[topCondition]
      : "General Medicine";

    let windowHours;
    let priority;
    switch (severity) {
      case "MODERATE":
        windowHours = 24;
        priority = "HIGH";
        break;
      case "MILD":
        windowHours = 72;
        priority = "ROUTINE";
        break;
      default:
        windowHours = 168; // 1 week wellness check
        priority = "LOW";
    }

    const suggestedTime = new Date(Date.now() + windowHours * 60 * 60 * 1000);

    return {
      agent: this.name,
      type: "follow-up",
      department,
      priority,
      windowHours,
      suggestedTime: suggestedTime.toISOString(),
      note:
        priority === "ROUTINE"
          ? "Book a routine consultation within 3 days if symptoms persist."
          : priority === "HIGH"
          ? "Book a same-day or next-day consultation — symptoms warrant prompt review."
          : "Optional wellness check-in within the week.",
    };
  }

  /**
   * Create a PRIORITY appointment as part of the Emergency Agent's
   * autonomous action chain.
   */
  createPriorityAppointment({ user, triageResult, hospital }) {
    const suggestedTime = new Date(Date.now() + 30 * 60 * 1000); // ASAP / within 30 min

    return {
      agent: this.name,
      type: "emergency-walk-in",
      priority: "CRITICAL",
      department: "Emergency Room",
      patient: user?.name || "Unknown patient",
      hospital: hospital?.name || "Nearest available emergency facility",
      suggestedTime: suggestedTime.toISOString(),
      note:
        "AUTO-GENERATED: Proceed immediately to the Emergency Room. " +
        "Do not wait for a scheduled slot. Inform staff of: " +
        (triageResult?.symptoms || []).join(", ") +
        ".",
    };
  }
}

module.exports = new AppointmentAgent();
