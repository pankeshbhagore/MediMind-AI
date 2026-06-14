import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, TrendingUp, TrendingDown, Minus, ShieldAlert, Activity, Calendar } from "lucide-react";
import api from "../../utils/api";

/**
 * DigitalTwinCard — Loophole #4
 * Shows the patient's living digital twin: severity trend,
 * risk flags, chronic condition summary, and last visit info.
 */
const DigitalTwinCard = ({ compact = false }) => {
  const [twin, setTwin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/agentic/digital-twin")
      .then(res => setTwin(res.data.data.twin))
      .catch(() => setTwin(null))
      .finally(() => setLoading(false));
  }, []);

  const TrendIcon = twin?.trendDirection === "worsening"
    ? TrendingDown
    : twin?.trendDirection === "improving"
      ? TrendingUp
      : Minus;

  const trendColor = twin?.trendDirection === "worsening"
    ? "#ef4444"
    : twin?.trendDirection === "improving"
      ? "#22c55e"
      : "#94a3b8";

  if (loading) return (
    <div className="glass-card" style={{ padding: 20, textAlign: "center" }}>
      <div className="spinner" style={{ width: 24, height: 24, margin: "0 auto 8px" }} />
      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Building Digital Twin…</div>
    </div>
  );

  if (!twin) return null;

  return (
    <div className="glass-card" style={{ padding: compact ? 16 : 22 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <User size={18} color="#8b5cf6" />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>Digital Twin</div>
          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {twin.totalConsultations} consultations · Updated {new Date(twin.lastUpdated).toLocaleDateString("en-IN")}
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 100, background: `${trendColor}15`, border: `1px solid ${trendColor}30` }}>
          <TrendIcon size={13} color={trendColor} />
          <span style={{ fontSize: 11, color: trendColor, fontWeight: 700, textTransform: "capitalize" }}>
            {twin.trendDirection || "stable"}
          </span>
        </div>
      </div>

      {/* Severity counts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 14 }}>
        {[
          { label: "Emergency", count: twin.severityCounts?.EMERGENCY || 0, color: "#ef4444" },
          { label: "Moderate", count: twin.severityCounts?.MODERATE || 0, color: "#f59e0b" },
          { label: "Mild", count: twin.severityCounts?.MILD || 0, color: "#22c55e" },
        ].map(({ label, count, color }) => (
          <div key={label} style={{ textAlign: "center", padding: "8px 4px", background: `${color}08`, border: `1px solid ${color}20`, borderRadius: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color }}>{count}</div>
            <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Risk flags */}
      {twin.riskFlags?.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
            <ShieldAlert size={12} color="#f59e0b" /> Risk Flags
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {twin.riskFlags.map((flag, i) => (
              <span key={i} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 100, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)", color: "#f59e0b" }}>
                {flag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recurring symptoms */}
      {!compact && twin.recurringSymptoms?.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
            <Activity size={12} color="#06b6d4" /> Recurring Symptoms
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {twin.recurringSymptoms.slice(0, 6).map((s, i) => (
              <span key={i} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 100, background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)", color: "#06b6d4" }}>
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Health score */}
      {twin.healthScore !== undefined && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 900, color: twin.healthScore >= 70 ? "#22c55e" : twin.healthScore >= 50 ? "#f59e0b" : "#ef4444" }}>
            {twin.healthScore}
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>Health Score</div>
            <div style={{ fontSize: 10, color: "var(--text-muted)" }}>Based on 90-day history</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigitalTwinCard;
