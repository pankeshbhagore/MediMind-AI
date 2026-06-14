import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, Clock, SkipForward, ChevronDown, ChevronUp, Zap, Brain, AlertCircle } from "lucide-react";

/**
 * AgentTracePanel
 * ================
 * Renders the `agentTrace` array from the Supervisor Orchestrator,
 * showing judges that MediMind is genuinely multi-agent — not a
 * single LLM call in a trench coat.
 *
 * Each entry in agentTrace looks like:
 *   { agent: "SymptomTriageAgent", status: "completed", severity: "EMERGENCY", source: "ai+ml+rules" }
 */

const AGENT_META = {
  SymptomTriageAgent:    { icon: "🩺", color: "#ef4444", stage: 1, label: "Symptom & Triage" },
  KnowledgeRAGAgent:     { icon: "📚", color: "#3b82f6", stage: 1, label: "Knowledge / RAG" },
  DrugInteractionAgent:  { icon: "💊", color: "#f59e0b", stage: 1, label: "Drug Interactions" },
  DigitalTwinAgent:      { icon: "🧬", color: "#8b5cf6", stage: 1, label: "Digital Twin" },
  HistoryRiskAgent:      { icon: "📋", color: "#06b6d4", stage: 1, label: "History & Risk" },
  DecisionAgent:         { icon: "⚖️", color: "#22c55e", stage: 2, label: "Decision" },
  RecommendationAgent:   { icon: "💡", color: "#14b8a6", stage: 3, label: "Recommendation" },
  EmergencyAgent:        { icon: "🚨", color: "#dc2626", stage: 4, label: "Emergency Chain" },
  HospitalAgent:         { icon: "🏥", color: "#6366f1", stage: 4, label: "Hospital Locator" },
  AppointmentAgent:      { icon: "📅", color: "#f97316", stage: 4, label: "Appointment" },
  TranslationAgent:      { icon: "🌐", color: "#10b981", stage: 5, label: "Translation" },
};

const STAGE_LABELS = {
  1: "Parallel Analysis (Stage 1)",
  2: "Decision Synthesis (Stage 2)",
  3: "Recommendations (Stage 3)",
  4: "Autonomous Actions (Stage 4)",
  5: "Localisation (Stage 5)",
};

function StatusIcon({ status }) {
  if (status === "completed") return <CheckCircle size={14} color="#22c55e" />;
  if (status === "skipped") return <SkipForward size={14} color="#94a3b8" />;
  return <Clock size={14} color="#f59e0b" />;
}

function AgentCard({ entry, index, expanded, onToggle }) {
  const meta = AGENT_META[entry.agent] || { icon: "🤖", color: "#64748b", stage: 0, label: entry.agent };
  const skipped = entry.status === "skipped";

  const extras = Object.entries(entry)
    .filter(([k]) => !["agent", "status", "reason"].includes(k))
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      style={{
        background: skipped ? "rgba(255,255,255,0.01)" : `${meta.color}10`,
        border: `1px solid ${skipped ? "rgba(255,255,255,0.06)" : meta.color + "30"}`,
        borderRadius: 10, padding: "10px 14px", cursor: extras.length ? "pointer" : "default",
        opacity: skipped ? 0.55 : 1,
      }}
      onClick={() => extras.length && onToggle(index)}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 18 }}>{meta.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: skipped ? "#94a3b8" : meta.color }}>
            {meta.label}
          </div>
          <div style={{ fontSize: 10, color: "#64748b", fontFamily: "monospace" }}>{entry.agent}</div>
        </div>
        <StatusIcon status={entry.status} />
        {skipped && <span style={{ fontSize: 10, color: "#64748b" }}>SKIPPED</span>}
        {extras.length > 0 && (expanded ? <ChevronUp size={13} color="#64748b" /> : <ChevronDown size={13} color="#64748b" />)}
      </div>

      <AnimatePresence>
        {expanded && extras.length > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            style={{ overflow: "hidden", marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            {extras.map((e, i) => (
              <div key={i} style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace", marginBottom: 2 }}>
                {entry.status === "skipped" && i === 0
                  ? <span style={{ color: "#f59e0b" }}>reason: {entry.reason}</span>
                  : e
                }
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const AgentTracePanel = ({ agentTrace = [], actionsTaken = [], decision = null, processingTimeMs = null }) => {
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [showActions, setShowActions] = useState(true);

  const toggle = (i) => setExpandedIdx(expandedIdx === i ? null : i);

  // Group agents by stage
  const stages = {};
  agentTrace.forEach((entry) => {
    const stage = AGENT_META[entry.agent]?.stage || 0;
    if (!stages[stage]) stages[stage] = [];
    stages[stage].push(entry);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Brain size={18} color="#8b5cf6" />
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 15, margin: 0 }}>Agent Execution Trace</h3>
        </div>
        <div style={{ display: "flex", gap: 8, marginLeft: "auto", flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 100, background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.25)", color: "#8b5cf6" }}>
            {agentTrace.length} agents
          </span>
          {processingTimeMs && (
            <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 100, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: "#22c55e" }}>
              ⚡ {processingTimeMs < 1000 ? `${processingTimeMs}ms` : `${(processingTimeMs / 1000).toFixed(1)}s`}
            </span>
          )}
          {decision?.confidence && (
            <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 100, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", color: "#3b82f6" }}>
              {decision.confidence}% confidence
            </span>
          )}
        </div>
      </div>

      {/* Decision Summary */}
      {decision && (
        <div style={{ padding: "12px 14px", background: decision.severity === "EMERGENCY" ? "rgba(239,68,68,0.08)" : decision.severity === "MODERATE" ? "rgba(245,158,11,0.08)" : "rgba(34,197,94,0.08)", border: `1px solid ${decision.severity === "EMERGENCY" ? "rgba(239,68,68,0.25)" : decision.severity === "MODERATE" ? "rgba(245,158,11,0.25)" : "rgba(34,197,94,0.25)"}`, borderRadius: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: decision.reasoning?.length ? 8 : 0 }}>
            {decision.severity === "EMERGENCY" ? <AlertCircle size={15} color="#ef4444" /> : <Zap size={15} color="#22c55e" />}
            <span style={{ fontSize: 13, fontWeight: 700, color: decision.severity === "EMERGENCY" ? "#ef4444" : decision.severity === "MODERATE" ? "#f59e0b" : "#22c55e" }}>
              Decision: {decision.severity} {decision.escalated ? "(escalated by Digital Twin)" : ""}
            </span>
          </div>
          {decision.reasoning?.map((r, i) => (
            <div key={i} style={{ fontSize: 11, color: "#94a3b8", marginBottom: 2 }}>• {r}</div>
          ))}
        </div>
      )}

      {/* Pipeline stages */}
      {Object.entries(stages).sort(([a], [b]) => a - b).map(([stage, entries]) => (
        <div key={stage}>
          <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700, marginBottom: 8 }}>
            {STAGE_LABELS[stage] || `Stage ${stage}`}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {entries.map((entry, i) => {
              const globalIdx = agentTrace.indexOf(entry);
              return (
                <AgentCard key={globalIdx} entry={entry} index={globalIdx} expanded={expandedIdx === globalIdx} onToggle={toggle} />
              );
            })}
          </div>
        </div>
      ))}

      {/* Autonomous Actions */}
      {actionsTaken?.length > 0 && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", marginBottom: 8 }} onClick={() => setShowActions(!showActions)}>
            <span style={{ fontSize: 10, color: "#f97316", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>
              Autonomous Actions Taken ({actionsTaken.length})
            </span>
            {showActions ? <ChevronUp size={12} color="#f97316" /> : <ChevronDown size={12} color="#f97316" />}
          </div>
          <AnimatePresence>
            {showActions && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {actionsTaken.map((action, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      style={{ padding: "8px 12px", background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.2)", borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#f97316", marginBottom: 2 }}>
                        Step {action.step}: {action.action}
                      </div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>{action.detail}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default AgentTracePanel;
