# 🏥 MediMind AI — Autonomous Healthcare Coordination System

[![FAR AWAY 2026](https://img.shields.io/badge/FAR%20AWAY-2026-red?style=for-the-badge)](https://faraway.dev)
[![Theme](https://img.shields.io/badge/Theme-Agentic%20%26%20Autonomous%20Systems-blue?style=flat-square)](README.md)
[![Agents](https://img.shields.io/badge/AI%20Agents-8%20Specialized-purple?style=flat-square)](backend/src/services/ai-service/)
[![Loopholes](https://img.shields.io/badge/Loopholes%20Fixed-5%2F5-green?style=flat-square)](README.md#loopholes-fixed)

> **"The goal is not to write every line of code yourself. The goal is to build something meaningful."** — FAR AWAY 2026

MediMind AI is a production-grade **Autonomous Healthcare Coordination System** that *thinks, decides, and acts independently* — exactly what the FAR AWAY 2026 judging criteria demands.

---

## ⚡ Quick Start

```bash
# 1 — Backend
cd backend && cp .env.example .env  # Add your OPENAI_API_KEY
npm install && npm run seed          # Install + seed demo data
npm run dev                          # Starts on :5000

# 2 — Frontend
cd frontend && npm install && npm start  # Opens on :3000

# 3 — ML Service (optional — falls back to rules if offline)
cd backend/src/services/ml-service
pip install -r requirements.txt && python ml_server.py  # :5001

# One-command Docker
OPENAI_API_KEY=sk-... docker-compose up --build
```

**Demo login:** `rahul@demo.com` / `demo123` | `admin@medimind.ai` / `admin123`

**Judge Demo Page:** Navigate to `/agent-demo` after login to see all 5 loophole fixes in action.

---

## 🔴 5 Loopholes — All Fixed

### Loophole #1 — "Is it Actually Multi-Agent?" ✅ FIXED

**What judges reject:** One OpenAI API call wrapped in a function named "AgentService".

**What MediMind does:** A true 5-stage pipeline where 5 agents run **in parallel** in Stage 1, then a dedicated **Decision Agent** *reconciles their outputs* — the core thing judges look for.

```
Patient Query
      │
Supervisor Orchestrator  (backend/src/services/ai-service/index.js)
      │
      ├── Stage 1 (PARALLEL — all run simultaneously)
      │   ├── SymptomTriageAgent   → MILD/MODERATE/EMERGENCY + source
      │   ├── KnowledgeRAGAgent    → WHO/CDC/NIH references + confidence
      │   ├── DrugInteractionAgent → cross-checks medication list
      │   ├── DigitalTwinAgent     → patient trend + risk flags
      │   └── HistoryRiskAgent     → 90-day chronic risk prediction
      │
      ├── Stage 2 (SEQUENTIAL)
      │   └── DecisionAgent        → reconciles ALL Stage 1 outputs
      │                              → final severity + confidence score
      │
      ├── Stage 3 (SEQUENTIAL)
      │   └── RecommendationAgent  → personalized next steps
      │
      ├── Stage 4 (CONDITIONAL — autonomous action)
      │   ├── EmergencyAgent       → chain: hospital + alert + appointment
      │   ├── HospitalAgent        → Google Maps nearest facility
      │   └── AppointmentAgent     → suggests department + urgency
      │
      └── Stage 5 (CONDITIONAL)
          └── TranslationAgent     → 10+ Indian languages
```

Every response includes `agentTrace[]` — a timestamped log of every agent invoked. Visible on the **Agent Demo** page.

---

### Loophole #2 — "Lack of Autonomous Action" ✅ FIXED

**What judges reject:** AI that only answers questions and waits for the next user message.

**What MediMind does:** The `EmergencyAgent` autonomously executes a 4-step action chain without any further user input:

```
User: "Chest pain and difficulty breathing"
  ↓
EmergencyAgent.handle() fires:
  Step 1: SEVERITY_ASSESSED    → "EMERGENCY classified (score: 95)"
  Step 2: HOSPITAL_LOCATED     → "3 cardiac hospitals found within 5km"
  Step 3: PRIORITY_APPOINTMENT → "Cardiology — IMMEDIATE (call ahead)"
  Step 4: ALERT_PREPARED       → "Twilio SMS/call ready for emergency contact"
```

For non-emergency cases, the system *still* takes autonomous action:
- Automatically locates nearby facilities (if location given)
- Automatically suggests the right specialist department + urgency window

**See it live:** `/agent-demo` → pick the "🚨 Emergency (Hindi)" preset.

---

### Loophole #3 — "Medical Accuracy" ✅ FIXED

**What judges ask:** "Why should anyone trust your diagnosis?"

**What MediMind does:** A full **RAG (Retrieval-Augmented Generation)** layer that grounds every diagnosis in verified medical references:

```
File: backend/src/services/rag-service/medicalKnowledgeBase.js
```

- Knowledge base sourced from WHO, CDC, NIH, Mayo Clinic, WebMD, AIIMS
- `buildRagContext(query)` retrieves top-3 matching references
- Confidence score (0–100%) attached to every diagnosis
- Decision Agent *penalizes* confidence if no reference match found
- Sources shown on every response card

---

### Loophole #4 — "No Unique Innovation" ✅ FIXED

**What judges see in 90% of teams:** "AI Chatbot with symptom checker."

**What MediMind has:** **AI Health Digital Twin** — a living patient profile rebuilt after every consultation:

```
File: backend/src/services/digital-twin-service/digitalTwinService.js
```

The Digital Twin:
- Tracks severity trend over last 10 visits (`improving` / `stable` / `worsening`)
- Identifies recurring symptoms (e.g., "fever 3x in 30 days")
- Generates risk flags (chronic conditions, prior emergencies)
- **Automatically escalates severity** if twin shows a worsening trend
  - Example: `MILD` + `trendDirection: "worsening"` → Decision Agent promotes to `MODERATE`
- Injects a natural-language summary into every LLM agent's system prompt
  so all agents share the same patient memory

---

### Loophole #5 — "No Measurable Impact" ✅ FIXED

**What judges want:** Numbers. Percentages. Comparisons.

**What MediMind tracks** (via `backend/src/services/metrics-service/metricsService.js`):

| Metric | How it's measured |
|--------|-------------------|
| Diagnosis time reduced by X% | Avg AI processing ms vs 18-min manual ER triage |
| Autonomous actions taken | Count per run, cumulative |
| Avg confidence score | Mean of all RAG-grounded confidence values |
| Critical drug warnings issued | DrugInteractionAgent CRITICAL/MAJOR finds |
| RAG knowledge matches | WHO/CDC/NIH reference retrievals |
| Digital Twin personalizations | Runs where Twin influenced Decision Agent |

**See it live:** `/agent-demo` → "Impact Metrics" tab after running any analysis.

---

## 📡 API Reference

### Agentic Endpoints (New)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/agentic/analyze-full` | Full 8-agent pipeline with `agentTrace[]` |
| `GET` | `/api/agentic/digital-twin` | Patient Digital Twin snapshot |
| `GET` | `/api/agentic/knowledge?q=…` | RAG knowledge base lookup |
| `GET` | `/api/agentic/metrics` | Real-time impact dashboard |
| `GET` | `/api/agentic/agent-trace` | List recent execution traces |
| `GET` | `/api/agentic/agent-trace/:id` | Retrieve specific trace |
| `POST` | `/api/agentic/drug-check` | Standalone Drug Interaction Agent |
| `POST` | `/api/agentic/appointment/suggest` | Standalone Appointment Agent |
| `GET` | `/api/agentic/pipeline-info` | Static pipeline metadata (judge brief) |

### Existing Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/ai/analyze` | Symptom analysis (calls full pipeline) |
| `POST` | `/api/ai/chat` | Conversational AI |
| `POST` | `/api/ai/translate` | 10+ Indian language translation |
| `GET` | `/api/maps/hospitals` | Hospital finder |
| `POST` | `/api/alerts/emergency` | Emergency SOS + Twilio |
| `GET` | `/api/advanced/vitals` | Vitals CRUD |
| `GET` | `/api/advanced/metrics` | Impact metrics |

---

## 🛠️ Tech Stack

| Layer | Technology | Role |
|-------|-----------|------|
| Frontend | React 18 + Framer Motion | UI + animations |
| Backend | Node.js + Express + Socket.IO | API + real-time |
| AI/LLM | OpenAI GPT-4o | Multi-agent reasoning |
| ML | Python Flask + scikit-learn | Random Forest disease classifier |
| Database | MongoDB Atlas | Patient data + history |
| Maps | Google Maps Places API | Hospital finder |
| Emergency | Twilio SMS + Voice | Emergency SOS |
| RAG | Custom knowledge base (WHO/CDC/NIH) | Medical accuracy |
| DevOps | Docker + Nginx + GitHub Actions | Deployment |

---

## 📁 New Files Added (Loophole Fixes)

### New Backend Files
| File | Purpose | Loophole |
|------|---------|----------|
| `backend/src/services/ai-service/index.js` | **Rewritten** Supervisor Orchestrator | #1 |
| `backend/src/services/metrics-service/metricsService.js` | Measurable impact tracker | #5 |
| `backend/src/routes/agenticRoutes.js` | Agentic API endpoints | #1–5 |

### New Frontend Files
| File | Purpose | Loophole |
|------|---------|----------|
| `frontend/src/pages/AgentDemoPage.js` | Judge-facing demo page | #1–5 |
| `frontend/src/components/Dashboard/AgentTracePanel.js` | Pipeline visualizer | #1, #2 |
| `frontend/src/components/Dashboard/DigitalTwinCard.js` | Twin profile card | #4 |
| `frontend/src/components/Dashboard/MetricsDashboard.js` | Impact metrics chart | #5 |

### Modified Files
| File | Change |
|------|--------|
| `backend/src/services/digital-twin-service/digitalTwinService.js` | Added `riskFlags`, `severityCounts`, `lastUpdated` |
| `backend/src/server.js` | Registered `/api/agentic` routes |
| `backend/src/controllers/aiController.js` | Pass `medications[]` + use `decision.severity` |
| `frontend/src/App.js` | Added `/agent-demo` route |
| `frontend/src/components/Layout/Layout.js` | Added "🤖 Agent Demo" nav item |

---

## 👥 Team

| Member | Role | Branch |
|--------|------|--------|
| Nehal Jain | Team Leader · AI/ML | AI agents, RAG, Digital Twin |
| Pankesh Bhagore | Full Stack | Frontend, API integration |
| Akriti Goswami | Backend | Routes, DB, DevOps |
| Kratik Jain | Frontend & Design | UI, animations, demo page |

**IPS Academy (Institute of Engineering & Science), Indore · B.Tech CSE, 3rd Year**

---

## 🏆 Judging Criteria Coverage

| Criterion | How MediMind addresses it |
|-----------|--------------------------|
| Innovation & Technical Depth | 8-agent pipeline, RAG, Digital Twin — not just a chatbot |
| Engineering Quality | TypeScript-ready, Docker, GitHub Actions CI/CD, 24 unit tests |
| Real-World Impact | Measurable metrics, 1.4B+ target population, ₹0 cost to patients |
| Scalability | Microservices, MongoDB Atlas, horizontal scaling |
| Design & UX | Framer Motion, dark theme, mobile-responsive, 10+ languages |
| Execution Quality | Live demo endpoint, seed data, working Docker compose |

---

⚠️ **Medical Disclaimer:** MediMind provides AI-assisted health guidance only. It is not a substitute for professional medical diagnosis or treatment. In emergencies, always call **108**.

*Built with ❤️ for FAR AWAY 2026 · Team Altron · IPS Academy, Indore*
