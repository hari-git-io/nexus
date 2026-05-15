import { useState, useEffect, useRef } from "react";
import MealPrepWizard from "./MealPrepWizard";
import ForgeSimulator from "./ForgeSimulator";

const SYSTEM_PROMPT = `You are NEXUS, an elite AI task planning agent. When given a goal, you break it down into a precise, actionable mission plan.

Respond ONLY with a valid JSON object in this exact format:
{
  "mission": "short mission title (5 words max)",
  "objective": "one sentence describing the overall objective",
  "phases": [
    {
      "id": 1,
      "phase": "Phase name",
      "duration": "estimated time (e.g. 2 hours)",
      "steps": [
        { "id": "1.1", "action": "specific action", "detail": "brief detail on how", "priority": "HIGH|MED|LOW" }
      ]
    }
  ],
  "successMetrics": ["metric 1", "metric 2", "metric 3"],
  "risks": ["risk 1", "risk 2"]
}

Return 2-4 phases, each with 2-4 steps. Be specific, tactical, and actionable. No markdown, no explanation — pure JSON only.`;

const glitchChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%";

function GlitchText({ text, active }) {
  const [display, setDisplay] = useState(text);
  useEffect(() => {
    if (!active) { setDisplay(text); return; }
    let iter = 0;
    const interval = setInterval(() => {
      setDisplay(text.split("").map((char, i) =>
        i < iter ? char : char === " " ? " " : glitchChars[Math.floor(Math.random() * glitchChars.length)]
      ).join(""));
      iter += 1;
      if (iter > text.length) clearInterval(interval);
    }, 40);
    return () => clearInterval(interval);
  }, [text, active]);
  return <span>{display}</span>;
}

function HexGrid() {
  return (
    <svg style={{ position: "fixed", inset: 0, width: "100%", height: "100%", opacity: 0.04, pointerEvents: "none", zIndex: 0 }}>
      <defs>
        <pattern id="hex" x="0" y="0" width="60" height="52" patternUnits="userSpaceOnUse">
          <polygon points="30,2 58,17 58,47 30,62 2,47 2,17" fill="none" stroke="#00f5ff" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hex)" />
    </svg>
  );
}

function ScanLine() {
  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,245,255,0.015) 2px, rgba(0,245,255,0.015) 4px)",
      pointerEvents: "none", zIndex: 1
    }} />
  );
}

const priorityColors = { HIGH: "#ff4d6d", MED: "#ffd166", LOW: "#06d6a0" };
const priorityGlow = { HIGH: "rgba(255,77,109,0.4)", MED: "rgba(255,209,102,0.4)", LOW: "rgba(6,214,160,0.4)" };

function StepCard({ step, phaseIndex, stepIndex }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), (phaseIndex * 300) + (stepIndex * 120));
    return () => clearTimeout(t);
  }, [phaseIndex, stepIndex]);

  return (
    <div style={{
      opacity: mounted ? 1 : 0, transform: mounted ? "translateX(0)" : "translateX(-20px)",
      transition: "all 0.4s cubic-bezier(0.23,1,0.32,1)",
      background: "rgba(0,245,255,0.03)", border: "1px solid rgba(0,245,255,0.12)",
      borderLeft: `3px solid ${priorityColors[step.priority]}`,
      borderRadius: "4px", padding: "12px 16px", marginBottom: "8px",
      position: "relative", overflow: "hidden"
    }}>
      <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
        background: `linear-gradient(135deg, transparent 70%, ${priorityGlow[step.priority]} 200%)`,
        pointerEvents: "none" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#00f5ff", opacity: 0.6 }}>{step.id}</span>
            <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px", color: "#e0f7ff" }}>{step.action}</span>
          </div>
          <p style={{ margin: 0, fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "rgba(180,230,255,0.55)", lineHeight: 1.5 }}>{step.detail}</p>
        </div>
        <span style={{
          fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", fontWeight: 700,
          color: priorityColors[step.priority], border: `1px solid ${priorityColors[step.priority]}`,
          padding: "2px 6px", borderRadius: "2px", whiteSpace: "nowrap", flexShrink: 0,
          boxShadow: `0 0 8px ${priorityGlow[step.priority]}`
        }}>{step.priority}</span>
      </div>
    </div>
  );
}

function PhaseBlock({ phase, index }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ marginBottom: "20px" }}>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", background: "rgba(0,245,255,0.06)", border: "1px solid rgba(0,245,255,0.2)",
        borderRadius: "6px", padding: "12px 16px", cursor: "pointer",
        display: "flex", alignItems: "center", gap: 12, marginBottom: open ? 10 : 0,
        transition: "background 0.2s"
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: "50%", background: "rgba(0,245,255,0.1)",
          border: "2px solid #00f5ff", display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "'Share Tech Mono', monospace", fontSize: "12px", color: "#00f5ff", flexShrink: 0
        }}>{index + 1}</div>
        <div style={{ flex: 1, textAlign: "left" }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px", color: "#00f5ff", letterSpacing: "0.1em" }}>
            PHASE {index + 1}: {phase.phase.toUpperCase()}
          </div>
        </div>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "rgba(0,245,255,0.5)", marginRight: 8 }}>
          ⏱ {phase.duration}
        </span>
        <span style={{ color: "rgba(0,245,255,0.5)", fontSize: 12 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && phase.steps.map((step, si) => (
        <StepCard key={step.id} step={step} phaseIndex={index} stepIndex={si} />
      ))}
    </div>
  );
}

function PulsingDot({ color = "#00f5ff" }) {
  return (
    <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%",
      background: color, boxShadow: `0 0 8px ${color}`,
      animation: "pulse 1.2s ease-in-out infinite" }} />
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("mission");
  const [goal, setGoal] = useState("");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("nexus_api_key") || "");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [status, setStatus] = useState("idle");
  const [plan, setPlan] = useState(null);
  const [loadingMsg, setLoadingMsg] = useState("INITIALIZING NEXUS...");
  const [charCount, setCharCount] = useState(0);

  const loadingMessages = [
    "PARSING OBJECTIVE...", "ANALYZING CONSTRAINTS...",
    "COMPUTING OPTIMAL PATH...", "ALLOCATING RESOURCES...",
    "GENERATING MISSION PLAN...", "COMPILING DIRECTIVES..."
  ];

  useEffect(() => {
    if (status !== "loading") return;
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % loadingMessages.length;
      setLoadingMsg(loadingMessages[i]);
    }, 800);
    return () => clearInterval(interval);
  }, [status]);

  function saveApiKey(key) {
    setApiKey(key);
    localStorage.setItem("nexus_api_key", key);
    setShowKeyInput(false);
  }

  async function runAgent() {
    if (!goal.trim() || status === "loading") return;
    if (!apiKey) { setShowKeyInput(true); return; }
    setStatus("loading"); setPlan(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: `Goal: ${goal}` }]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const raw = data.content.find(b => b.type === "text")?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setPlan(parsed);
      setStatus("done");
    } catch (e) {
      console.error(e);
      setStatus("error");
    }
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Orbitron:wght@700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #020c14; color: #e0f7ff; }
        @keyframes pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.4; transform:scale(0.8); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeSlideUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes flicker { 0%,100%{opacity:1}50%{opacity:0.85}75%{opacity:0.95} }
        @keyframes scanMove { 0% { transform: translateY(-100%); } 100% { transform: translateY(100vh); } }
        .goal-input:focus { outline: none; border-color: rgba(0,245,255,0.5) !important; box-shadow: 0 0 20px rgba(0,245,255,0.15) !important; }
        .launch-btn:hover:not(:disabled) { background: rgba(0,245,255,0.15) !important; box-shadow: 0 0 30px rgba(0,245,255,0.3) !important; }
        .launch-btn:active:not(:disabled) { transform: scale(0.98); }
        .key-input:focus { outline: none; border-color: rgba(0,245,255,0.5) !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: rgba(0,245,255,0.05); }
        ::-webkit-scrollbar-thumb { background: rgba(0,245,255,0.3); border-radius: 2px; }
      `}</style>

      <HexGrid />
      <ScanLine />
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, height: "2px",
        background: "linear-gradient(90deg, transparent, #00f5ff, transparent)",
        animation: "scanMove 6s linear infinite", opacity: 0.3, zIndex: 2, pointerEvents: "none"
      }} />

      <div style={{ position: "relative", zIndex: 10, minHeight: "100vh", padding: "0 24px 60px" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", paddingTop: 40 }}>

          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 6 }}>
            <div style={{
              width: 44, height: 44, border: "2px solid #00f5ff", borderRadius: "8px",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "rgba(0,245,255,0.08)", boxShadow: "0 0 20px rgba(0,245,255,0.2)"
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="#00f5ff" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M2 17L12 22L22 17" stroke="#00f5ff" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="#00f5ff" strokeWidth="1.5" strokeLinejoin="round" opacity="0.5"/>
              </svg>
            </div>
            <div>
              <h1 style={{
                fontFamily: "'Orbitron', sans-serif", fontSize: "22px", fontWeight: 900,
                color: "#00f5ff", letterSpacing: "0.2em", animation: "flicker 4s ease-in-out infinite",
                textShadow: "0 0 20px rgba(0,245,255,0.5)"
              }}>NEXUS</h1>
              <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.5)", letterSpacing: "0.15em" }}>
                MISSION PLANNING SYSTEM v2.4.1
              </div>
            </div>
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
              <button onClick={() => setShowKeyInput(!showKeyInput)} style={{
                background: "transparent", border: "1px solid rgba(0,245,255,0.2)", borderRadius: "4px",
                padding: "4px 10px", cursor: "pointer", fontFamily: "'Share Tech Mono', monospace",
                fontSize: "9px", color: apiKey ? "#06d6a0" : "#ffd166", letterSpacing: "0.1em"
              }}>
                {apiKey ? "✓ API KEY SET" : "⚠ SET API KEY"}
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <PulsingDot color="#06d6a0" />
                <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#06d6a0" }}>ONLINE</span>
              </div>
            </div>
          </div>

          <div style={{ height: "1px", background: "linear-gradient(90deg, rgba(0,245,255,0.4), transparent)", marginBottom: 32 }} />

          {/* Tab Navigation */}
          <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
            {[
              { id: "mission", label: "🎯 MISSION PLANNER" },
              { id: "meal", label: "🍳 MEAL PREP" },
              { id: "forge", label: "⚡ FORGE" }
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                background: activeTab === tab.id ? "rgba(0,245,255,0.1)" : "transparent",
                border: `1px solid ${activeTab === tab.id ? "rgba(0,245,255,0.4)" : "rgba(0,245,255,0.2)"}`,
                borderRadius: "6px", padding: "10px 20px", cursor: "pointer",
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
                color: activeTab === tab.id ? "#00f5ff" : "rgba(0,245,255,0.5)",
                letterSpacing: "0.1em", transition: "all 0.2s",
                boxShadow: activeTab === tab.id ? "0 0 15px rgba(0,245,255,0.2)" : "none"
              }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* API Key Modal */}
          {showKeyInput && (
            <div style={{
              background: "rgba(0,10,20,0.95)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "10px", padding: "20px", marginBottom: 20,
              animation: "fadeSlideUp 0.3s ease"
            }}>
              <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.5)", marginBottom: 10, letterSpacing: "0.1em" }}>
                ◈ ANTHROPIC API KEY — stored in localStorage, never leaves your browser
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  className="key-input"
                  type="password"
                  defaultValue={apiKey}
                  placeholder="sk-ant-..."
                  id="apiKeyInput"
                  style={{
                    flex: 1, background: "rgba(0,245,255,0.04)", border: "1px solid rgba(0,245,255,0.2)",
                    borderRadius: "4px", padding: "8px 12px", fontFamily: "'Share Tech Mono', monospace",
                    fontSize: "12px", color: "#e0f7ff", transition: "border-color 0.2s"
                  }}
                />
                <button onClick={() => saveApiKey(document.getElementById("apiKeyInput").value)} style={{
                  background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
                  borderRadius: "4px", padding: "8px 16px", cursor: "pointer",
                  fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
                  color: "#00f5ff", letterSpacing: "0.1em"
                }}>SAVE</button>
              </div>
            </div>
          )}

          {/* Mission Planner Tab */}
          {activeTab === "mission" && (
            <div style={{ animation: "fadeSlideUp 0.3s ease" }}>

          {/* Input Section */}
          <div style={{
            background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
            borderRadius: "12px", padding: "24px", marginBottom: 28,
            boxShadow: "0 0 40px rgba(0,245,255,0.05)", backdropFilter: "blur(10px)"
          }}>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "rgba(0,245,255,0.5)", marginBottom: 10, letterSpacing: "0.1em" }}>
              ◈ ENTER MISSION OBJECTIVE
            </div>
            <textarea
              className="goal-input"
              value={goal}
              onChange={e => { setGoal(e.target.value); setCharCount(e.target.value.length); }}
              onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) runAgent(); }}
              placeholder="e.g. Launch a SaaS product in 30 days, Learn machine learning from scratch, Build and grow a YouTube channel..."
              rows={3}
              style={{
                width: "100%", background: "rgba(0,245,255,0.04)",
                border: "1px solid rgba(0,245,255,0.2)", borderRadius: "6px",
                padding: "14px 16px", fontFamily: "'Share Tech Mono', monospace",
                fontSize: "13px", color: "#e0f7ff", resize: "none",
                transition: "border-color 0.2s, box-shadow 0.2s", lineHeight: 1.6
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
              <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.3)" }}>
                {charCount} CHARS · CMD+ENTER TO LAUNCH
              </span>
              <button
                className="launch-btn"
                onClick={runAgent}
                disabled={!goal.trim() || status === "loading"}
                style={{
                  background: "rgba(0,245,255,0.08)", border: "1px solid rgba(0,245,255,0.4)",
                  borderRadius: "6px", padding: "10px 28px",
                  cursor: goal.trim() && status !== "loading" ? "pointer" : "not-allowed",
                  fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
                  color: "#00f5ff", letterSpacing: "0.15em", transition: "all 0.2s",
                  opacity: !goal.trim() ? 0.4 : 1, boxShadow: "0 0 15px rgba(0,245,255,0.1)"
                }}>
                {status === "loading" ? "▶ COMPUTING..." : "▶ LAUNCH AGENT"}
              </button>
            </div>
          </div>

          {/* Loading */}
          {status === "loading" && (
            <div style={{
              background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.15)",
              borderRadius: "12px", padding: "40px", textAlign: "center", animation: "fadeSlideUp 0.4s ease"
            }}>
              <div style={{
                width: 48, height: 48, border: "2px solid rgba(0,245,255,0.2)",
                borderTop: "2px solid #00f5ff", borderRadius: "50%",
                animation: "spin 0.8s linear infinite", margin: "0 auto 20px"
              }} />
              <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "13px", color: "#00f5ff", letterSpacing: "0.2em" }}>
                <GlitchText text={loadingMsg} active={true} />
              </div>
            </div>
          )}

          {/* Error */}
          {status === "error" && (
            <div style={{
              background: "rgba(255,77,109,0.06)", border: "1px solid rgba(255,77,109,0.3)",
              borderRadius: "12px", padding: "20px", textAlign: "center",
              fontFamily: "'Share Tech Mono', monospace", fontSize: "13px", color: "#ff4d6d"
            }}>
              ⚠ NEXUS ENCOUNTERED AN ERROR — CHECK YOUR API KEY AND RETRY
            </div>
          )}

          {/* Plan Output */}
          {status === "done" && plan && (
            <div style={{ animation: "fadeSlideUp 0.5s cubic-bezier(0.23,1,0.32,1)" }}>
              <div style={{
                background: "linear-gradient(135deg, rgba(0,245,255,0.08), rgba(0,245,255,0.02))",
                border: "1px solid rgba(0,245,255,0.25)", borderRadius: "12px",
                padding: "24px", marginBottom: 20, boxShadow: "0 0 40px rgba(0,245,255,0.08)"
              }}>
                <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.4)", marginBottom: 6, letterSpacing: "0.15em" }}>
                  ◈ MISSION CLASSIFIED
                </div>
                <h2 style={{
                  fontFamily: "'Orbitron', sans-serif", fontSize: "20px", fontWeight: 900,
                  color: "#00f5ff", letterSpacing: "0.15em", marginBottom: 10,
                  textShadow: "0 0 15px rgba(0,245,255,0.4)"
                }}>
                  <GlitchText text={(plan.mission || "MISSION").toUpperCase()} active={true} />
                </h2>
                <p style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "15px", color: "rgba(180,230,255,0.7)", lineHeight: 1.6 }}>
                  {plan.objective}
                </p>
                <div style={{ display: "flex", gap: 20, marginTop: 20, flexWrap: "wrap" }}>
                  {[
                    { label: "PHASES", value: plan.phases?.length },
                    { label: "TOTAL STEPS", value: plan.phases?.reduce((a, p) => a + p.steps.length, 0) },
                    { label: "METRICS", value: plan.successMetrics?.length },
                    { label: "RISKS", value: plan.risks?.length }
                  ].map(s => (
                    <div key={s.label} style={{
                      background: "rgba(0,245,255,0.06)", border: "1px solid rgba(0,245,255,0.15)",
                      borderRadius: "6px", padding: "10px 16px", textAlign: "center", minWidth: 80
                    }}>
                      <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "20px", fontWeight: 700, color: "#00f5ff" }}>{s.value}</div>
                      <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", color: "rgba(0,245,255,0.4)", marginTop: 2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {plan.phases?.map((phase, i) => (
                <PhaseBlock key={i} phase={phase} index={i} />
              ))}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 4 }}>
                <div style={{
                  background: "rgba(6,214,160,0.04)", border: "1px solid rgba(6,214,160,0.2)",
                  borderRadius: "8px", padding: "18px"
                }}>
                  <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#06d6a0", letterSpacing: "0.15em", marginBottom: 12 }}>
                    ✓ SUCCESS METRICS
                  </div>
                  {plan.successMetrics?.map((m, i) => (
                    <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
                      <span style={{ color: "#06d6a0", flexShrink: 0, fontSize: 12 }}>◆</span>
                      <span style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.7)", lineHeight: 1.4 }}>{m}</span>
                    </div>
                  ))}
                </div>
                <div style={{
                  background: "rgba(255,77,109,0.04)", border: "1px solid rgba(255,77,109,0.2)",
                  borderRadius: "8px", padding: "18px"
                }}>
                  <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#ff4d6d", letterSpacing: "0.15em", marginBottom: 12 }}>
                    ⚠ RISK FACTORS
                  </div>
                  {plan.risks?.map((r, i) => (
                    <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
                      <span style={{ color: "#ff4d6d", flexShrink: 0, fontSize: 12 }}>◆</span>
                      <span style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.7)", lineHeight: 1.4 }}>{r}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ textAlign: "center", marginTop: 24 }}>
                <button onClick={() => { setPlan(null); setStatus("idle"); setGoal(""); setCharCount(0); }}
                  style={{
                    background: "transparent", border: "1px solid rgba(0,245,255,0.2)", borderRadius: "6px",
                    padding: "8px 24px", cursor: "pointer", fontFamily: "'Share Tech Mono', monospace",
                    fontSize: "11px", color: "rgba(0,245,255,0.5)", letterSpacing: "0.1em"
                  }}>
                  ↺ NEW MISSION
                </button>
              </div>
            </div>
          )}
            </div>
          )}

          {/* Meal Prep Tab */}
          {activeTab === "meal" && (
            <MealPrepWizard apiKey={apiKey} />
          )}

          {/* Forge Tab */}
          {activeTab === "forge" && (
            <ForgeSimulator apiKey={apiKey} />
          )}
        </div>
      </div>
    </>
  );
}
