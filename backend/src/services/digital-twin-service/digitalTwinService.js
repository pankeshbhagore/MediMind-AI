/**
 * Digital Twin Service
 * ------------------------------------------------------------------
 * Loophole #4 fix — "No Unique Innovation".
 *
 * Maintains a living "Health Digital Twin" for each patient: a
 * structured snapshot of past symptoms, conditions, medications,
 * vitals trends and computed risk trajectory. Every agent in the
 * multi-agent pipeline reads/writes to this shared twin so that
 * decisions are *personalized* and *cumulative* rather than
 * stateless single-shot chatbot replies.
 *
 * This module is intentionally DB-light: it derives the twin from
 * the existing User document (healthHistory, medicalHistory) plus
 * optional Vitals records, so no schema migration is required.
 */

const { calculateHealthScore } = require("../../utils/helpers");

/**
 * Build (or refresh) a patient's Digital Twin snapshot.
 *
 * @param {object} user - Mongoose User document (or plain object)
 * @param {object[]} [vitalsRecords] - optional recent Vitals docs
 * @returns {object} digitalTwin
 */
function buildDigitalTwin(user, vitalsRecords = []) {
  const history = user.healthHistory || [];
  const recent = history.slice(-15);

  // --- Symptom frequency map (recurring complaints) ---
  const symptomFreq = {};
  recent.forEach((entry) => {
    (entry.symptoms || []).forEach((s) => {
      const key = String(s).toLowerCase().trim();
      symptomFreq[key] = (symptomFreq[key] || 0) + 1;
    });
  });
  const recurringSymptoms = Object.entries(symptomFreq)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([symptom, count]) => ({ symptom, occurrences: count }));

  // --- Severity trend (last 10 visits) ---
  const severityScore = { EMERGENCY: 3, MODERATE: 2, MILD: 1, NORMAL: 0 };
  const severityTrend = recent.slice(-10).map((e) => ({
    date: e.createdAt,
    severity: e.severity,
    score: severityScore[e.severity] ?? 0,
  }));

  let trendDirection = "stable";
  if (severityTrend.length >= 2) {
    const firstHalf = severityTrend.slice(0, Math.ceil(severityTrend.length / 2));
    const secondHalf = severityTrend.slice(Math.ceil(severityTrend.length / 2));
    const avg = (arr) => arr.reduce((s, x) => s + x.score, 0) / (arr.length || 1);
    const diff = avg(secondHalf) - avg(firstHalf);
    if (diff > 0.4) trendDirection = "worsening";
    else if (diff < -0.4) trendDirection = "improving";
  }

  // --- Vitals trend ---
  const vitalsTrend = (vitalsRecords || []).slice(-10).map((v) => ({
    date: v.createdAt,
    bloodPressure: v.bloodPressure,
    heartRate: v.heartRate,
    bloodSugar: v.bloodSugar?.value,
    riskLevel: v.mlRisk?.risk_level,
  }));

  // --- Chronic condition + medication snapshot ---
  const medicalHistory = user.medicalHistory || {};

  // --- Overall risk trajectory (combines severity trend + vitals risk) ---
  const lastVitalsRisk = vitalsTrend.length
    ? vitalsTrend[vitalsTrend.length - 1].riskLevel
    : null;

  let riskTrajectory = "low";
  if (trendDirection === "worsening" || lastVitalsRisk === "high") {
    riskTrajectory = "high";
  } else if (
    trendDirection === "stable" &&
    (lastVitalsRisk === "medium" || recurringSymptoms.length > 0)
  ) {
    riskTrajectory = "medium";
  }

  const healthScore = calculateHealthScore(history);

  return {
    userId: user._id,
    name: user.name,
    age: user.age,
    gender: user.gender,
    generatedAt: new Date().toISOString(),

    // Core profile
    chronicConditions: medicalHistory.chronicConditions || [],
    allergies: medicalHistory.allergies || [],
    currentMedications: medicalHistory.currentMedications || [],

    // Derived intelligence (this is the "twin")
    healthScore,
    recurringSymptoms,
    severityTrend,
    trendDirection,
    vitalsTrend,
    riskTrajectory,

    totalConsultations: history.length,
    lastConsultation: history.length ? history[history.length - 1] : null,
    lastUpdated: new Date().toISOString(),

    // Derived fields used by Supervisor Orchestrator's DecisionAgent
    riskFlags: [
      ...((medicalHistory.chronicConditions || []).length ? [`${(medicalHistory.chronicConditions || []).length} chronic condition(s): ${(medicalHistory.chronicConditions || []).slice(0, 2).join(", ")}`] : []),
      ...(riskTrajectory === "high" ? ["High risk trajectory"] : []),
      ...(trendDirection === "worsening" ? ["Worsening symptom trend"] : []),
      ...(history.filter(h => h.severity === "EMERGENCY").length > 0 ? ["Prior emergency visit on record"] : []),
    ],
    severityCounts: {
      EMERGENCY: history.filter(h => h.severity === "EMERGENCY").length,
      MODERATE: history.filter(h => h.severity === "MODERATE").length,
      MILD: history.filter(h => !["EMERGENCY", "MODERATE"].includes(h.severity)).length,
    },
  };
}

/**
 * Produce a compact natural-language summary of the digital twin,
 * suitable for injecting into LLM agent prompts so every agent
 * "remembers" the patient.
 */
function summarizeTwinForPrompt(twin) {
  const parts = [];
  parts.push(`Patient: ${twin.name || "Unknown"}, Age ${twin.age || "N/A"}, ${twin.gender || "N/A"}`);
  parts.push(`Health Score: ${twin.healthScore}/100, Risk Trajectory: ${twin.riskTrajectory} (${twin.trendDirection})`);

  if (twin.chronicConditions.length) {
    parts.push(`Chronic Conditions: ${twin.chronicConditions.join(", ")}`);
  }
  if (twin.currentMedications.length) {
    parts.push(`Current Medications: ${twin.currentMedications.join(", ")}`);
  }
  if (twin.allergies.length) {
    parts.push(`Allergies: ${twin.allergies.join(", ")}`);
  }
  if (twin.recurringSymptoms.length) {
    parts.push(
      `Recurring Symptoms: ${twin.recurringSymptoms
        .slice(0, 5)
        .map((r) => `${r.symptom} (x${r.occurrences})`)
        .join(", ")}`
    );
  }
  parts.push(`Total Consultations: ${twin.totalConsultations}`);

  return parts.join("\n");
}

module.exports = { buildDigitalTwin, summarizeTwinForPrompt };
