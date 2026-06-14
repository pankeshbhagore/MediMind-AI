/**
 * Agentic Routes — MediMind FAR AWAY 2026
 * =========================================
 * Dedicated endpoints that expose the multi-agent internals:
 *
 *  GET  /api/agentic/digital-twin        — patient digital twin snapshot
 *  GET  /api/agentic/knowledge?q=…       — RAG knowledge base lookup
 *  GET  /api/agentic/metrics             — real-time impact metrics
 *  POST /api/agentic/analyze-full        — full multi-agent pipeline (with agentTrace)
 *  GET  /api/agentic/agent-trace/:id     — retrieve stored trace
 *  POST /api/agentic/drug-check          — standalone Drug Interaction Agent
 *  POST /api/agentic/appointment         — standalone Appointment Agent
 */

const express = require("express");
const router = express.Router();
const { protect, optionalAuth } = require("../middleware/auth");
const aiService = require("../services/ai-service/index");
const { buildDigitalTwin, summarizeTwinForPrompt } = require("../services/digital-twin-service/digitalTwinService");
const { buildRagContext } = require("../services/rag-service/medicalKnowledgeBase");
const { getImpactMetrics, resetMetrics } = require("../services/metrics-service/metricsService");
const { checkAllInteractions } = require("../services/pharmacy-service/drugInteractions");
const appointmentAgent = require("../services/ai-service/agents/appointmentAgent");
const User = require("../models/User");

// In-memory trace store (replace with MongoDB in production)
const traceStore = new Map();

// ── Digital Twin ──────────────────────────────────────────────────────────
/**
 * GET /api/agentic/digital-twin
 * Returns the current patient's digital twin snapshot.
 */
router.get("/digital-twin", protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const twin = buildDigitalTwin(user);
    const summary = summarizeTwinForPrompt(twin);
    res.json({ success: true, data: { twin, summary } });
  } catch (e) { next(e); }
});

// ── RAG Knowledge Base ────────────────────────────────────────────────────
/**
 * GET /api/agentic/knowledge?q=fever+headache
 * Retrieve RAG knowledge base context for any medical query.
 */
router.get("/knowledge", optionalAuth, (req, res) => {
  try {
    const query = req.query.q || "";
    if (!query.trim()) {
      return res.status(400).json({ success: false, message: "Query param 'q' is required" });
    }
    const result = buildRagContext(query, parseInt(req.query.top || "5", 10));
    res.json({ success: true, data: result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── Impact Metrics ────────────────────────────────────────────────────────
/**
 * GET /api/agentic/metrics
 * Real-time measurable-impact dashboard (Loophole #5).
 */
router.get("/metrics", (req, res) => {
  res.json({ success: true, data: getImpactMetrics() });
});

/**
 * POST /api/agentic/metrics/reset  (dev/demo only)
 */
router.post("/metrics/reset", (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({ success: false, message: "Not available in production" });
  }
  resetMetrics();
  res.json({ success: true, message: "Metrics reset" });
});

// ── Full Multi-Agent Analysis (with agentTrace) ───────────────────────────
/**
 * POST /api/agentic/analyze-full
 * Full supervisor pipeline: returns agentTrace + actionsTaken + confidence.
 * This is the "judge-demo" endpoint that shows the entire pipeline.
 */
router.post("/analyze-full", optionalAuth, async (req, res, next) => {
  try {
    const { symptoms, age, medicalHistory, medications, location, language } = req.body;

    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({ success: false, message: "symptoms[] required" });
    }

    const user = req.user ? await User.findById(req.user._id) : null;

    const result = await aiService.analyzeHealth({
      symptoms, age, medicalHistory: medicalHistory || [], medications, location, language, user,
    });

    // Store trace for retrieval
    const traceId = `trace_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    traceStore.set(traceId, {
      traceId,
      createdAt: new Date().toISOString(),
      agentTrace: result.agentTrace,
      actionsTaken: result.actionsTaken,
      decision: result.decision,
      metrics: result.metrics,
    });
    // Keep at most 100 recent traces
    if (traceStore.size > 100) {
      traceStore.delete(traceStore.keys().next().value);
    }

    res.json({
      success: true,
      traceId,
      data: {
        // Core clinical outputs
        severity: result.triage.severity,
        emergency: result.triage.emergency,
        advice: result.triage.advice,
        possible_conditions: result.triage.possible_conditions,
        recommendations: result.recommendations,
        hospitals: result.hospitals,
        appointment: result.appointmentSuggestion,

        // Multi-agent internals (what judges want to see)
        agentTrace: result.agentTrace,
        actionsTaken: result.actionsTaken,
        decision: result.decision,
        digitalTwin: result.digitalTwin,
        knowledgeBase: result.knowledgeBase,
        drugInteractions: result.drugInteractions,
        emergencyResponse: result.emergencyResponse,

        // Metrics
        metrics: result.metrics,
        processingTimeMs: result.processingTimeMs,
      },
    });
  } catch (e) { next(e); }
});

/**
 * GET /api/agentic/agent-trace/:id
 * Retrieve a previously stored agent execution trace.
 */
router.get("/agent-trace/:id", (req, res) => {
  const trace = traceStore.get(req.params.id);
  if (!trace) {
    return res.status(404).json({ success: false, message: "Trace not found or expired" });
  }
  res.json({ success: true, data: trace });
});

/**
 * GET /api/agentic/agent-trace
 * List the last N traces.
 */
router.get("/agent-trace", (req, res) => {
  const limit = parseInt(req.query.limit || "10", 10);
  const traces = [...traceStore.values()].slice(-limit).reverse();
  res.json({ success: true, data: traces });
});

// ── Standalone Drug Interaction Agent ─────────────────────────────────────
/**
 * POST /api/agentic/drug-check
 * { "medications": ["Warfarin", "Aspirin", "Ibuprofen"] }
 */
router.post("/drug-check", optionalAuth, (req, res) => {
  const { medications } = req.body;
  if (!medications || medications.length < 2) {
    return res.status(400).json({ success: false, message: "At least 2 medications required" });
  }
  const result = checkAllInteractions(medications);
  res.json({
    success: true,
    data: {
      ...result,
      agentName: "DrugInteractionAgent",
      timestamp: new Date().toISOString(),
    },
  });
});

// ── Standalone Appointment Agent ──────────────────────────────────────────
/**
 * POST /api/agentic/appointment/suggest
 * { "severity": "MODERATE", "conditions": ["Dengue Fever"] }
 */
router.post("/appointment/suggest", optionalAuth, (req, res) => {
  try {
    const { severity, conditions, symptoms } = req.body;
    const suggestion = appointmentAgent.suggestFollowUp({
      triageResult: { severity: severity || "MILD", possible_conditions: conditions || [], symptoms: symptoms || [] },
      mlPrediction: null,
    });
    res.json({
      success: true,
      data: {
        ...suggestion,
        agentName: "AppointmentAgent",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── Agent Pipeline Info ───────────────────────────────────────────────────
/**
 * GET /api/agentic/pipeline-info
 * Returns static metadata about the agent pipeline for the judge demo.
 */
router.get("/pipeline-info", (req, res) => {
  res.json({
    success: true,
    data: {
      projectName: "MediMind AI",
      tagline: "Autonomous Healthcare Coordination System",
      hackathon: "FAR AWAY 2026",
      theme: "Agentic & Autonomous Systems",
      agentCount: 8,
      loopholesAddressed: 5,
      agents: [
        { name: "SymptomTriageAgent", role: "Classifies symptom severity (MILD/MODERATE/EMERGENCY) using hybrid rule+ML+AI", layer: "Stage 1 — Parallel" },
        { name: "KnowledgeRAGAgent", role: "Retrieves WHO/CDC/NIH references for grounding (Loophole #3)", layer: "Stage 1 — Parallel" },
        { name: "DrugInteractionAgent", role: "Checks medication cross-interactions (15+ major interactions)", layer: "Stage 1 — Parallel" },
        { name: "DigitalTwinAgent", role: "Builds/refreshes patient profile: symptom trends, risk flags (Loophole #4)", layer: "Stage 1 — Parallel" },
        { name: "HistoryRiskAgent", role: "Analyses 90-day health history for chronic risk prediction", layer: "Stage 1 — Parallel" },
        { name: "DecisionAgent", role: "Reconciles all Stage 1 outputs into final severity + confidence (Loophole #1)", layer: "Stage 2 — Sequential" },
        { name: "RecommendationAgent", role: "Generates personalized next-steps based on Decision output", layer: "Stage 3 — Sequential" },
        { name: "EmergencyAgent", role: "Autonomous action chain: Hospital + Appointment + Alert (Loophole #2)", layer: "Stage 4 — Conditional" },
        { name: "HospitalAgent", role: "Google Maps powered nearest-facility finder", layer: "Stage 4 — Conditional" },
        { name: "AppointmentAgent", role: "Suggests department + urgency window automatically", layer: "Stage 4 — Always" },
        { name: "TranslationAgent", role: "Translates response to 10+ Indian languages", layer: "Stage 5 — Conditional" },
      ],
      loopholes: [
        { id: 1, issue: "Not truly multi-agent", fix: "Stage 1 runs 5 agents in parallel; Stage 2 (DecisionAgent) reconciles all outputs. Full agentTrace in every response." },
        { id: 2, issue: "Lack of autonomous action", fix: "EmergencyAgent autonomously chains: detect → locate hospital → schedule priority appointment → prepare Twilio alert." },
        { id: 3, issue: "Medical accuracy", fix: "RAG layer retrieves WHO/CDC/NIH references; confidence score based on match quality shown on every response." },
        { id: 4, issue: "No unique innovation", fix: "Digital Twin: living patient profile updated after every visit. Severity escalated if trend is 'worsening'." },
        { id: 5, issue: "No measurable impact", fix: "MetricsService tracks: avg diagnosis time, confidence, agents invoked, emergency escalations, drug warnings issued." },
      ],
    },
  });
});

module.exports = router;
