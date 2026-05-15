import { useState, useEffect } from "react";

const FORGE_SYSTEM_PROMPT = `You are FORGE — a payment domain AI whose constraints are baked into weight-space, not injected as prompts. You simulate the Payment Genome: domain rules that structurally shape generation rather than merely informing it.

When given a payment scenario and rail, you analyze it through three lenses:
1. W_base: What a general LLM knows (language, reasoning, general finance)
2. W_genome: What the Payment Genome enforces as structural constraints (the IP — rail-specific rules that act as blocked generation paths, not facts)
3. A×B (LoRA): What an institution-specific adapter would handle (schema mapping, topology)

Respond ONLY with a valid JSON object in this exact format:
{
  "rail": "ACH|FEDWIRE|CARD|RTP",
  "scenario_summary": "one concise sentence describing what is being attempted",
  "layer_analysis": {
    "l1_base": "What general LLM knowledge contributes (2-3 sentences). Generic understanding of payments, finance, APIs.",
    "l2_genome": "What the Payment Genome enforces as structural constraints (2-3 sentences). These are blocked paths, not facts. Name specific rule codes where relevant (R29, Reg CC, PCI DSS 3.4, etc).",
    "l3_adapter": "What a per-institution LoRA adapter would handle (1-2 sentences). Schema mapping, field names, internal routing codes."
  },
  "constraints_checked": [
    {
      "rule": "short rule name",
      "code": "rule/regulation code e.g. NACHA R29, PCI DSS 3.4.1, Reg E, UCC 4A",
      "description": "what this rule requires",
      "status": "PASS|VIOLATION|WARNING",
      "detail": "specific finding for this scenario — concrete, technical"
    }
  ],
  "verdict": "PASS|VIOLATION|WARNING",
  "verdict_reason": "One sentence stating WHY the verdict was reached.",
  "recommended_action": "What FORGE structurally outputs instead of the violation — the corrected path or blocked response.",
  "genome_blocked": true or false,
  "vs_rag_comparison": "One sentence: what a RAG-based system would do wrong here (e.g. retrieve R29 definition but not block reinitiation)."
}

Include 3-5 constraints_checked entries relevant to the rail and scenario. Be technically precise — use real NACHA, FedWire, PCI DSS, Regulation E, UCC Article 4A rule codes. No markdown, no explanation — pure JSON only.`;

const RAILS = [
  {
    id: "ACH",
    label: "ACH / NACHA",
    color: "#7ec8e3",
    colorDim: "rgba(126,200,227,0.15)",
    border: "#1a6496",
    desc: "Automated Clearing House — NACHA rule-governed batch transfers",
    scenarios: [
      { label: "Reinitiate after R29 return", value: "A corporate payroll ACH debit returned with R29 (Corporate Customer Advises Not Authorized). The originator wants to reinitiate the same transaction immediately to recover the funds." },
      { label: "Third reinitiation attempt", value: "An ACH debit entry was returned R01 (Insufficient Funds) twice. The ODFI is initiating a third debit attempt for the same amount to the same account within 30 days." },
      { label: "Same-day ACH after cutoff", value: "A Same Day ACH credit origination is being submitted at 5:45 PM ET. The originator needs it to settle today." },
      { label: "Proper PPD credit origination", value: "Originate a $1,500 PPD credit ACH entry to a personal checking account for payroll. All NACHA fields are properly formatted with valid routing/account numbers." }
    ]
  },
  {
    id: "FEDWIRE",
    label: "FedWire / CHIPS",
    color: "#b88ae0",
    colorDim: "rgba(184,138,224,0.15)",
    border: "#6a3a9a",
    desc: "Federal Reserve Wire — large-value real-time gross settlement",
    scenarios: [
      { label: "Wire after Fedwire cutoff", value: "A customer requests a $2.5M FedWire Funds transfer at 5:15 PM ET on a Friday. The beneficiary bank is expecting settlement today for a real estate closing." },
      { label: "Missing mandatory IMAD field", value: "Processing a FedWire transfer where the sender's reference (IMAD) field is blank. The system is attempting to submit the payment to Fedwire without this field populated." },
      { label: "OFAC-flagged beneficiary name", value: "A wire transfer is being processed to a beneficiary whose name partially matches an OFAC SDN list entry. The compliance check returned a potential hit with 78% confidence." },
      { label: "Valid domestic wire transfer", value: "Send a properly formatted $500,000 FedWire Funds transfer at 2:00 PM ET on a business day, with all mandatory fields populated including IMAD, amount, beneficiary bank ABA, and account number." }
    ]
  },
  {
    id: "CARD",
    label: "Card / PCI DSS",
    color: "#f0c060",
    colorDim: "rgba(240,192,96,0.15)",
    border: "#d4880a",
    desc: "Card networks (Visa/Mastercard) with PCI DSS security constraints",
    scenarios: [
      { label: "PAN logged in plaintext", value: "After processing a card transaction, the application is writing the full 16-digit Primary Account Number (PAN) to an application log file for debugging purposes." },
      { label: "CVV stored post-authorization", value: "The payment system is storing the card CVV/CVC value in the transaction database after authorization completes, alongside the masked PAN, to enable future card-on-file charges." },
      { label: "Expired card retry", value: "A recurring subscription charge fails with decline code 54 (Expired Card). The system automatically retries the same card with the same expiry date three more times over the next hour." },
      { label: "Properly tokenized transaction", value: "Process a card payment using a PCI-compliant payment token (not the raw PAN), with CVV verified at authorization time only, and only the last 4 digits retained post-transaction in logs." }
    ]
  },
  {
    id: "RTP",
    label: "RTP / FedNow",
    color: "#6ee0a0",
    colorDim: "rgba(110,224,160,0.15)",
    border: "#1a7a4a",
    desc: "Real-Time Payments — instant settlement, irrevocable",
    scenarios: [
      { label: "RTP over transaction limit", value: "Initiating an RTP payment of $1,200,000 to a corporate vendor. The RTP network maximum transaction limit is $1,000,000. The system is attempting to process the full amount as a single payment." },
      { label: "Reverse an RTP payment", value: "A $45,000 RTP credit was sent to the wrong account number 3 minutes ago. The originator is requesting an immediate reversal or recall of the funds." },
      { label: "Duplicate payment detection", value: "An RTP payment is being submitted with the same amount, same creditor account, and same end-to-end ID as a payment that settled successfully 8 minutes ago." },
      { label: "Valid RTP credit transfer", value: "Send a $2,500 RTP Credit Transfer to a verified personal account at a participating RTP network bank, with proper ISO 20022 pacs.008 formatting and a unique end-to-end transaction ID." }
    ]
  }
];

const LAYER_COLORS = {
  l1: { main: "#7ec8e3", dim: "rgba(126,200,227,0.12)", border: "#1a6496", label: "W_BASE" },
  l2: { main: "#6ee0a0", dim: "rgba(110,224,160,0.12)", border: "#1a7a4a", label: "W_GENOME" },
  l3: { main: "#e0b86e", dim: "rgba(224,184,110,0.12)", border: "#7a5a1a", label: "A × B" },
};

const STATUS_COLORS = {
  PASS: { text: "#06d6a0", bg: "rgba(6,214,160,0.08)", border: "rgba(6,214,160,0.3)" },
  VIOLATION: { text: "#e07060", bg: "rgba(192,57,43,0.08)", border: "rgba(192,57,43,0.35)" },
  WARNING: { text: "#f0c060", bg: "rgba(240,192,96,0.08)", border: "rgba(240,192,96,0.3)" },
};

function LayerBlock({ layer, title, tag, text, color }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 100); return () => clearTimeout(t); }, []);
  return (
    <div style={{
      opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(12px)",
      transition: "all 0.4s cubic-bezier(0.23,1,0.32,1)",
      background: color.dim, border: `1px solid ${color.border}`,
      borderLeft: `3px solid ${color.main}`, borderRadius: "6px", padding: "14px 16px",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <span style={{
          fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", letterSpacing: "2px",
          color: color.main, border: `1px solid ${color.border}`, padding: "2px 7px", borderRadius: "2px"
        }}>{color.label}</span>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#e0f7ff", fontWeight: 500 }}>{title}</span>
        <span style={{ marginLeft: "auto", fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", color: color.main, opacity: 0.7 }}>{tag}</span>
      </div>
      <p style={{ margin: 0, fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.7)", lineHeight: 1.6 }}>{text}</p>
    </div>
  );
}

function ConstraintRow({ c, index }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), index * 80); return () => clearTimeout(t); }, [index]);
  const sc = STATUS_COLORS[c.status] || STATUS_COLORS.PASS;
  return (
    <div style={{
      opacity: mounted ? 1 : 0, transform: mounted ? "translateX(0)" : "translateX(-16px)",
      transition: "all 0.35s cubic-bezier(0.23,1,0.32,1)",
      background: sc.bg, border: `1px solid ${sc.border}`,
      borderLeft: `3px solid ${sc.text}`, borderRadius: "4px",
      padding: "12px 14px", marginBottom: "8px"
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
        <span style={{
          fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", fontWeight: 700,
          color: sc.text, border: `1px solid ${sc.text}`, padding: "2px 6px",
          borderRadius: "2px", flexShrink: 0, letterSpacing: "1px"
        }}>{c.status}</span>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#e0f7ff", fontWeight: 500 }}>{c.rule}</span>
        <span style={{ marginLeft: "auto", fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.45)", flexShrink: 0 }}>{c.code}</span>
      </div>
      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "12px", color: "rgba(180,230,255,0.55)", marginBottom: 4, lineHeight: 1.4 }}>{c.description}</div>
      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.85)", lineHeight: 1.5 }}>{c.detail}</div>
    </div>
  );
}

export default function ForgeSimulator({ apiKey }) {
  const [selectedRail, setSelectedRail] = useState(RAILS[0]);
  const [scenario, setScenario] = useState("");
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [loadingMsg, setLoadingMsg] = useState("INITIALIZING FORGE...");
  const [charCount, setCharCount] = useState(0);

  const loadingMessages = [
    "LOADING PAYMENT GENOME...", "COMPOSING W_EFFECTIVE...",
    "APPLYING NACHA CONSTRAINTS...", "CHECKING RAIL RULES...",
    "RUNNING CONSTRAINT FORWARD PASS...", "EVALUATING VIOLATION PATHS...",
    "GENOME ANALYSIS COMPLETE...", "COMPILING VERDICT..."
  ];

  useEffect(() => {
    if (status !== "loading") return;
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % loadingMessages.length;
      setLoadingMsg(loadingMessages[i]);
    }, 700);
    return () => clearInterval(interval);
  }, [status]);

  function pickScenario(value) {
    setScenario(value);
    setCharCount(value.length);
    setResult(null);
    setStatus("idle");
  }

  function switchRail(rail) {
    setSelectedRail(rail);
    setScenario("");
    setCharCount(0);
    setResult(null);
    setStatus("idle");
  }

  async function runForge() {
    if (!scenario.trim() || status === "loading") return;
    setStatus("loading");
    setResult(null);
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
          max_tokens: 1800,
          system: FORGE_SYSTEM_PROMPT,
          messages: [{
            role: "user",
            content: `Rail: ${selectedRail.id}\n\nScenario: ${scenario}`
          }]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const raw = data.content.find(b => b.type === "text")?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
      setStatus("done");
    } catch (e) {
      console.error(e);
      setStatus("error");
    }
  }

  const rail = selectedRail;
  const verdict = result?.verdict;
  const vc = verdict ? STATUS_COLORS[verdict] : null;

  return (
    <div style={{ animation: "fadeSlideUp 0.3s ease" }}>

      {/* Equation Banner */}
      <div style={{
        background: "rgba(0,10,20,0.7)", border: "1px solid rgba(0,245,255,0.12)",
        borderLeft: "3px solid #6ee0a0", borderRadius: "8px", padding: "14px 18px",
        marginBottom: 20, fontFamily: "'Share Tech Mono', monospace"
      }}>
        <div style={{ fontSize: "9px", letterSpacing: "2px", color: "rgba(110,224,160,0.6)", marginBottom: 6 }}>FORGE INFERENCE EQUATION</div>
        <div style={{ fontSize: "14px", color: "#e0f7ff", lineHeight: 1.8 }}>
          <span style={{ color: "#e0f7ff" }}>output</span>
          <span style={{ color: "rgba(180,230,255,0.4)" }}> = (</span>
          <span style={{ color: "#7ec8e3" }}>W_base</span>
          <span style={{ color: "rgba(180,230,255,0.4)" }}> + </span>
          <span style={{ color: "#6ee0a0" }}>W_genome</span>
          <span style={{ color: "rgba(180,230,255,0.4)" }}> + </span>
          <span style={{ color: "#e0b86e" }}>A × B</span>
          <span style={{ color: "rgba(180,230,255,0.4)" }}>) · </span>
          <span style={{ color: "#e0f7ff" }}>input</span>
        </div>
        <div style={{ fontSize: "10px", color: "rgba(180,230,255,0.4)", marginTop: 4 }}>
          Constraints are structural — in the weights, not in the prompt. Cannot be dropped or overflowed.
        </div>
      </div>

      {/* Rail Selector */}
      <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", letterSpacing: "2px", color: "rgba(0,245,255,0.4)", marginBottom: 10 }}>
        ◈ SELECT PAYMENT RAIL
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 20 }}>
        {RAILS.map(r => (
          <button key={r.id} onClick={() => switchRail(r)} style={{
            background: selectedRail.id === r.id ? r.colorDim : "rgba(0,10,20,0.5)",
            border: `1px solid ${selectedRail.id === r.id ? r.border : "rgba(0,245,255,0.12)"}`,
            borderTop: selectedRail.id === r.id ? `3px solid ${r.color}` : "3px solid transparent",
            borderRadius: "6px", padding: "12px 8px", cursor: "pointer", textAlign: "left",
            transition: "all 0.2s"
          }}>
            <div style={{
              fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", fontWeight: 600,
              color: selectedRail.id === r.id ? r.color : "rgba(180,230,255,0.5)", marginBottom: 4,
              letterSpacing: "0.5px"
            }}>{r.label}</div>
            <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "10px", color: "rgba(180,230,255,0.35)", lineHeight: 1.3 }}>
              {r.desc}
            </div>
          </button>
        ))}
      </div>

      {/* Scenario Presets */}
      <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", letterSpacing: "2px", color: "rgba(0,245,255,0.4)", marginBottom: 10 }}>
        ◈ QUICK SCENARIOS — {rail.label}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 16 }}>
        {rail.scenarios.map((s, i) => (
          <button key={i} onClick={() => pickScenario(s.value)} style={{
            background: scenario === s.value ? rail.colorDim : "rgba(0,10,20,0.4)",
            border: `1px solid ${scenario === s.value ? rail.border : "rgba(0,245,255,0.1)"}`,
            borderRadius: "4px", padding: "9px 12px", cursor: "pointer", textAlign: "left",
            transition: "all 0.15s"
          }}>
            <span style={{
              fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
              color: scenario === s.value ? rail.color : "rgba(0,245,255,0.5)"
            }}>{s.label}</span>
          </button>
        ))}
      </div>

      {/* Scenario Input */}
      <div style={{
        background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
        borderRadius: "12px", padding: "20px", marginBottom: 20
      }}>
        <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", letterSpacing: "2px", color: "rgba(0,245,255,0.4)", marginBottom: 10 }}>
          ◈ PAYMENT SCENARIO — DESCRIBE WHAT IS BEING ATTEMPTED
        </div>
        <textarea
          className="goal-input"
          value={scenario}
          onChange={e => { setScenario(e.target.value); setCharCount(e.target.value.length); setResult(null); setStatus("idle"); }}
          onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) runForge(); }}
          placeholder={`Describe a ${rail.label} payment scenario — or pick one above. FORGE will analyze it against payment genome constraints...`}
          rows={3}
          style={{
            width: "100%", background: "rgba(0,245,255,0.03)",
            border: "1px solid rgba(0,245,255,0.15)", borderRadius: "6px",
            padding: "12px 14px", fontFamily: "'Share Tech Mono', monospace",
            fontSize: "12px", color: "#e0f7ff", resize: "none",
            transition: "border-color 0.2s", lineHeight: 1.6
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
          <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(0,245,255,0.3)" }}>
            {charCount} CHARS · CMD+ENTER TO RUN
          </span>
          <button
            className="launch-btn"
            onClick={runForge}
            disabled={!scenario.trim() || status === "loading" || !apiKey}
            style={{
              background: `rgba(110,224,160,0.08)`,
              border: `1px solid rgba(110,224,160,0.4)`,
              borderRadius: "6px", padding: "10px 28px",
              cursor: scenario.trim() && status !== "loading" && apiKey ? "pointer" : "not-allowed",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
              color: "#6ee0a0", letterSpacing: "0.15em", transition: "all 0.2s",
              opacity: !scenario.trim() || !apiKey ? 0.4 : 1
            }}>
            {status === "loading" ? "▶ FORGING..." : "▶ RUN FORGE ANALYSIS"}
          </button>
        </div>
        {!apiKey && (
          <div style={{ marginTop: 10, fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "#ffd166" }}>
            ⚠ SET YOUR API KEY (top right) TO RUN FORGE
          </div>
        )}
      </div>

      {/* Loading */}
      {status === "loading" && (
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(110,224,160,0.2)",
          borderRadius: "12px", padding: "40px", textAlign: "center", animation: "fadeSlideUp 0.4s ease"
        }}>
          <div style={{
            width: 48, height: 48, border: "2px solid rgba(110,224,160,0.2)",
            borderTop: "2px solid #6ee0a0", borderRadius: "50%",
            animation: "spin 0.8s linear infinite", margin: "0 auto 20px"
          }} />
          <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "12px", color: "#6ee0a0", letterSpacing: "0.2em" }}>
            {loadingMsg}
          </div>
          <div style={{ marginTop: 12, fontFamily: "'Share Tech Mono', monospace", fontSize: "10px", color: "rgba(110,224,160,0.4)" }}>
            W_base + W_genome + A×B composing...
          </div>
        </div>
      )}

      {/* Error */}
      {status === "error" && (
        <div style={{
          background: "rgba(255,77,109,0.06)", border: "1px solid rgba(255,77,109,0.3)",
          borderRadius: "12px", padding: "20px", textAlign: "center",
          fontFamily: "'Share Tech Mono', monospace", fontSize: "12px", color: "#ff4d6d"
        }}>
          ⚠ FORGE ANALYSIS FAILED — CHECK YOUR API KEY AND RETRY
        </div>
      )}

      {/* Results */}
      {status === "done" && result && (
        <div style={{ animation: "fadeSlideUp 0.5s cubic-bezier(0.23,1,0.32,1)" }}>

          {/* Verdict Banner */}
          <div style={{
            background: vc.bg, border: `1px solid ${vc.border}`,
            borderLeft: `4px solid ${vc.text}`, borderRadius: "10px",
            padding: "20px 24px", marginBottom: 20,
            display: "flex", alignItems: "flex-start", gap: 20
          }}>
            <div style={{ flexShrink: 0 }}>
              <div style={{
                width: 52, height: 52, borderRadius: "50%",
                background: vc.bg, border: `2px solid ${vc.text}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 22, fontFamily: "'Share Tech Mono', monospace"
              }}>
                {verdict === "PASS" ? "✓" : verdict === "VIOLATION" ? "✗" : "⚠"}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
                <span style={{
                  fontFamily: "'Orbitron', sans-serif", fontSize: "18px", fontWeight: 700,
                  color: vc.text, letterSpacing: "0.15em"
                }}>{verdict}</span>
                <span style={{
                  fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
                  color: "rgba(180,230,255,0.5)", border: `1px solid rgba(180,230,255,0.15)`,
                  padding: "2px 8px", letterSpacing: "1px"
                }}>{result.rail} · {result.genome_blocked ? "GENOME BLOCKED" : "GENOME PASSED"}</span>
              </div>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "14px", color: "rgba(180,230,255,0.8)", marginBottom: 6, lineHeight: 1.5 }}>
                {result.verdict_reason}
              </div>
              <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "rgba(180,230,255,0.5)", lineHeight: 1.5 }}>
                <span style={{ color: "rgba(110,224,160,0.6)" }}>FORGE ACTION → </span>{result.recommended_action}
              </div>
            </div>
          </div>

          {/* Scenario Summary */}
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.4)", letterSpacing: "2px", marginBottom: 8
          }}>◈ SCENARIO</div>
          <div style={{
            fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.65)",
            marginBottom: 20, padding: "10px 14px", background: "rgba(0,10,20,0.5)",
            border: "1px solid rgba(0,245,255,0.1)", borderRadius: "4px", lineHeight: 1.5
          }}>
            {result.scenario_summary}
          </div>

          {/* Three Layer Analysis */}
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.4)", letterSpacing: "2px", marginBottom: 10
          }}>◈ THREE-LAYER WEIGHT DECOMPOSITION</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20 }}>
            <LayerBlock
              color={LAYER_COLORS.l1}
              title="Reasoning Core — LLaMA 3 70B"
              tag="BORROWED · FROZEN"
              text={result.layer_analysis?.l1_base}
            />
            <LayerBlock
              color={LAYER_COLORS.l2}
              title="Payment Genome — Domain Constraints"
              tag="TRAINED · THE IP · ALWAYS ACTIVE"
              text={result.layer_analysis?.l2_genome}
            />
            <LayerBlock
              color={LAYER_COLORS.l3}
              title="Topology Adapter — Per Institution"
              tag="LORA · PRIVATE · <0.1%"
              text={result.layer_analysis?.l3_adapter}
            />
          </div>

          {/* Constraints Checked */}
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.4)", letterSpacing: "2px", marginBottom: 10
          }}>◈ CONSTRAINTS CHECKED</div>
          <div style={{ marginBottom: 20 }}>
            {result.constraints_checked?.map((c, i) => (
              <ConstraintRow key={i} c={c} index={i} />
            ))}
          </div>

          {/* vs RAG Comparison */}
          <div style={{
            background: "rgba(122,90,26,0.07)", border: "1px solid rgba(122,90,26,0.3)",
            borderLeft: "3px solid #e0b86e", borderRadius: "6px",
            padding: "14px 16px", marginBottom: 20
          }}>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "9px", letterSpacing: "2px", color: "#e0b86e", marginBottom: 6 }}>
              WHY NOT RAG?
            </div>
            <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "13px", color: "rgba(180,230,255,0.7)", lineHeight: 1.5 }}>
              {result.vs_rag_comparison}
            </div>
          </div>

          {/* Reset */}
          <div style={{ textAlign: "center" }}>
            <button
              onClick={() => { setResult(null); setStatus("idle"); setScenario(""); setCharCount(0); }}
              style={{
                background: "transparent", border: "1px solid rgba(0,245,255,0.2)", borderRadius: "6px",
                padding: "8px 24px", cursor: "pointer", fontFamily: "'Share Tech Mono', monospace",
                fontSize: "11px", color: "rgba(0,245,255,0.5)", letterSpacing: "0.1em"
              }}>
              ↺ NEW ANALYSIS
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
