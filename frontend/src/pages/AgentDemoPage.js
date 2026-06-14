import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Play, AlertCircle, BookOpen, Dna, BarChart2, Pill, ChevronRight } from "lucide-react";
import AgentTracePanel from "../components/Dashboard/AgentTracePanel";
import MetricsDashboard from "../components/Dashboard/MetricsDashboard";
import DigitalTwinCard from "../components/Dashboard/DigitalTwinCard";
import api from "../utils/api";
import toast from "react-hot-toast";

/**
 * AgentDemoPage
 * =============
 * The "judge demo" page.  Allows a human to type symptoms, optionally
 * add medications and location, then fires the full multi-agent
 * pipeline and renders:
 *   1. Agent Execution Trace (Loophole #1)
 *   2. Autonomous Actions Taken (Loophole #2)
 *   3. RAG Knowledge Base match (Loophole #3)
 *   4. Digital Twin card (Loophole #4)
 *   5. Metrics Dashboard (Loophole #5)
 */

const DEMO_PRESETS = [
  {
    label: "🚨 Emergency (Hindi)",
    symptoms: ["chest pain", "breathing difficulty", "sweating", "arm pain"],
    age: 55, language: "hi",
    medications: ["Warfarin", "Aspirin"],
    desc: "Tests: Emergency chain, Drug Interaction (Warfarin+Aspirin = MAJOR), Translation",
  },
  {
    label: "📈 Worsening Trend",
    symptoms: ["fever", "headache", "fatigue"],
    age: 35, language: "en",
    medications: [],
    desc: "Tests: Digital Twin severity escalation when trend is 'worsening'",
  },
  {
    label: "💊 Drug Interaction",
    symptoms: ["joint pain", "back pain"],
    age: 45, language: "en",
    medications: ["Methotrexate", "Ibuprofen", "Aspirin"],
    desc: "Tests: Drug Interaction Agent (Methotrexate + NSAIDs = MAJOR)",
  },
  {
    label: "🩺 Routine Check (Tamil)",
    symptoms: ["mild headache", "fatigue", "mild fever"],
    age: 28, language: "ta",
    medications: [],
    desc: "Tests: Translation Agent, RAG knowledge, low-severity routing",
  },
];

const LoopholeTag = ({ num, label, fixed }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 100, background: fixed ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.08)", border: `1px solid ${fixed ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.2)"}`, fontSize: 11 }}>
    <span style={{ color: fixed ? "#22c55e" : "#ef4444", fontWeight: 700 }}>{fixed ? "✅" : "❌"} Loophole #{num}</span>
    <span style={{ color: "var(--text-muted)" }}>{label}</span>
  </div>
);

const AgentDemoPage = () => {
  const [symptoms, setSymptoms] = useState("");
  const [age, setAge] = useState("35");
  const [language, setLanguage] = useState("en");
  const [medications, setMedications] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("trace");

  const runAnalysis = async (presetData = null) => {
    const symsArr = presetData
      ? presetData.symptoms
      : symptoms.split(",").map(s => s.trim()).filter(Boolean);
    const medsArr = presetData
      ? presetData.medications
      : medications.split(",").map(s => s.trim()).filter(Boolean);

    if (!symsArr.length) { toast.error("Enter at least one symptom"); return; }

    setLoading(true); setResult(null);
    try {
      const payload = {
        symptoms: symsArr,
        age: parseInt(presetData?.age || age || "30", 10),
        language: presetData?.language || language,
        medications: medsArr,
        medicalHistory: [],
        ...(lat && lng ? { location: { lat: parseFloat(lat), lng: parseFloat(lng) } } : {}),
      };
      const res = await api.post("/agentic/analyze-full", payload);
      setResult(res.data.data);
      toast.success(`Analysis complete — ${res.data.data.agentTrace?.length || 0} agents ran`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { key: "trace",   label: "Agent Trace",    icon: Brain },
    { key: "rag",     label: "Knowledge Base", icon: BookOpen },
    { key: "twin",    label: "Digital Twin",   icon: Dna },
    { key: "metrics", label: "Impact Metrics", icon: BarChart2 },
    { key: "drugs",   label: "Drug Alerts",    icon: Pill },
  ];

  const severityColor = result
    ? (result.severity === "EMERGENCY" ? "#ef4444" : result.severity === "MODERATE" ? "#f59e0b" : "#22c55e")
    : "#64748b";

  return (
    <div style={{ padding: "24px 28px", maxWidth: 1200, margin: "0 auto" }}>
      {/* Page header */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Brain size={22} color="#8b5cf6" />
          </div>
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, margin: 0 }}>
              MediMind — Multi-Agent Demo
            </h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0 }}>
              FAR AWAY 2026 · Agentic &amp; Autonomous Systems · All 5 loopholes addressed
            </p>
          </div>
        </div>

        {/* Loophole status chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <LoopholeTag num={1} label="Multi-Agent" fixed />
          <LoopholeTag num={2} label="Autonomous Action" fixed />
          <LoopholeTag num={3} label="Medical Accuracy (RAG)" fixed />
          <LoopholeTag num={4} label="Digital Twin" fixed />
          <LoopholeTag num={5} label="Measurable Impact" fixed />
        </div>
      </motion.div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 24, alignItems: "start" }}>
        {/* ── Left: Input panel ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Manual input */}
          <div className="glass-card" style={{ padding: 20 }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 14, marginBottom: 14 }}>Run Analysis</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { label: "Symptoms *", val: symptoms, set: setSymptoms, placeholder: "fever, headache, chest pain (comma-separated)" },
                { label: "Age", val: age, set: setAge, placeholder: "35" },
                { label: "Medications", val: medications, set: setMedications, placeholder: "Warfarin, Aspirin (comma-separated)" },
                { label: "Latitude (opt)", val: lat, set: setLat, placeholder: "22.7196" },
                { label: "Longitude (opt)", val: lng, set: setLng, placeholder: "75.8577" },
              ].map(({ label, val, set, placeholder }) => (
                <div key={label}>
                  <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>{label}</label>
                  <input className="input" value={val} onChange={e => set(e.target.value)} placeholder={placeholder} style={{ padding: "8px 12px", fontSize: 13 }} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Language</label>
                <select className="input" value={language} onChange={e => setLanguage(e.target.value)} style={{ padding: "8px 12px", fontSize: 13 }}>
                  {[["en","English"],["hi","Hindi"],["ta","Tamil"],["te","Telugu"],["mr","Marathi"],["bn","Bengali"]].map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </div>
              <button onClick={() => runAnalysis()} disabled={loading} className="btn btn-primary" style={{ width: "100%", padding: "11px", fontSize: 14, marginTop: 4 }}>
                {loading ? <><div className="spinner" style={{ width: 16, height: 16 }} />Running {result ? "again" : "pipeline"}…</> : <><Play size={15} />Run Multi-Agent Pipeline</>}
              </button>
            </div>
          </div>

          {/* Demo presets */}
          <div className="glass-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10, fontWeight: 600 }}>⚡ Demo Presets</div>
            {DEMO_PRESETS.map((preset) => (
              <button key={preset.label} onClick={() => runAnalysis(preset)} disabled={loading}
                style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", width: "100%", padding: "9px 12px", marginBottom: 6, background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", borderRadius: 10, cursor: "pointer", textAlign: "left" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{preset.label}</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>{preset.desc}</div>
                </div>
                <ChevronRight size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
              </button>
            ))}
          </div>
        </div>

        {/* ── Right: Results panel ── */}
        <div>
          {!result && !loading && (
            <div style={{ textAlign: "center", padding: 60, color: "var(--text-muted)" }}>
              <Brain size={40} color="rgba(139,92,246,0.3)" style={{ marginBottom: 16 }} />
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Ready to demonstrate</div>
              <div style={{ fontSize: 13 }}>Run the pipeline or pick a demo preset to see all 8 agents in action.</div>
            </div>
          )}

          {loading && (
            <div style={{ textAlign: "center", padding: 60 }}>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                style={{ width: 48, height: 48, borderRadius: "50%", border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#8b5cf6", margin: "0 auto 16px" }} />
              <div style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 6 }}>Running 8-agent pipeline…</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Parallel Stage 1 → Decision → Actions</div>
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {/* Severity banner */}
                <div style={{ padding: "14px 18px", background: `${severityColor}10`, border: `1px solid ${severityColor}30`, borderRadius: 12, marginBottom: 16, display: "flex", alignItems: "center", gap: 12 }}>
                  {result.severity === "EMERGENCY" && <AlertCircle size={20} color="#ef4444" />}
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: severityColor }}>
                      {result.severity} — {result.decision?.confidence}% confidence
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {result.agentTrace?.length} agents · {result.processingTimeMs}ms · {result.actionsTaken?.length} autonomous actions
                      {result.decision?.escalated && " · ⬆️ severity escalated by Digital Twin"}
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "rgba(255,255,255,0.02)", borderRadius: 10, padding: 4, flexWrap: "wrap" }}>
                  {tabs.map(({ key, label, icon: Icon }) => (
                    <button key={key} onClick={() => setActiveTab(key)}
                      style={{ flex: 1, minWidth: 90, padding: "8px 6px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: activeTab === key ? 700 : 400, background: activeTab === key ? "var(--bg-card)" : "transparent", color: activeTab === key ? "var(--accent-cyan)" : "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, transition: "all 0.2s" }}>
                      <Icon size={13} />{label}
                    </button>
                  ))}
                </div>

                <div className="glass-card" style={{ padding: 22 }}>
                  {activeTab === "trace" && (
                    <AgentTracePanel agentTrace={result.agentTrace} actionsTaken={result.actionsTaken} decision={result.decision} processingTimeMs={result.processingTimeMs} />
                  )}
                  {activeTab === "rag" && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                        <BookOpen size={16} color="#3b82f6" />
                        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 15, margin: 0 }}>Knowledge Base (RAG)</h3>
                        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 100, background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.25)", color: "#3b82f6" }}>
                          {Math.round((result.knowledgeBase?.confidence || 0) * 100)}% confidence
                        </span>
                      </div>
                      {result.knowledgeBase?.sources?.length ? (
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>Sources matched:</div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {result.knowledgeBase.sources.map((s, i) => (
                              <span key={i} style={{ fontSize: 12, padding: "3px 10px", borderRadius: 100, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", color: "#3b82f6" }}>{s}</span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "16px 0" }}>No strong reference match — confidence penalized by Decision Agent.</div>
                      )}
                      {result.knowledgeBase?.references?.slice(0, 3).map((ref, i) => (
                        <div key={i} style={{ padding: "10px 14px", background: "rgba(59,130,246,0.05)", border: "1px solid rgba(59,130,246,0.15)", borderRadius: 10, marginBottom: 8 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: "#3b82f6", marginBottom: 4 }}>{ref.source}: {ref.condition}</div>
                          <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{ref.entry?.substr(0, 180)}…</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {activeTab === "twin" && <DigitalTwinCard />}
                  {activeTab === "metrics" && <MetricsDashboard />}
                  {activeTab === "drugs" && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                        <Pill size={16} color="#f59e0b" />
                        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 15, margin: 0 }}>Drug Interaction Check</h3>
                      </div>
                      {!result.drugInteractions ? (
                        <div style={{ fontSize: 13, color: "var(--text-muted)", padding: "16px 0" }}>No medications provided — Drug Interaction Agent skipped.</div>
                      ) : result.drugInteractions.total === 0 ? (
                        <div style={{ padding: "14px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: 10, fontSize: 13, color: "#22c55e" }}>
                          ✅ No interactions found between the provided medications.
                        </div>
                      ) : (
                        result.drugInteractions.interactions?.map((inter, i) => (
                          <div key={i} style={{ padding: "12px 14px", background: inter.severity === "CONTRAINDICATED" || inter.severity === "MAJOR" ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)", border: `1px solid ${inter.severity === "CONTRAINDICATED" || inter.severity === "MAJOR" ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`, borderRadius: 10, marginBottom: 8 }}>
                            <div style={{ fontWeight: 700, color: inter.severity === "CONTRAINDICATED" || inter.severity === "MAJOR" ? "#ef4444" : "#f59e0b", fontSize: 13, marginBottom: 4 }}>
                              {inter.severity}: {inter.drug1} + {inter.drug2}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>{inter.description}</div>
                            <div style={{ fontSize: 12, color: "#22c55e" }}>→ {inter.recommendation}</div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AgentDemoPage;
