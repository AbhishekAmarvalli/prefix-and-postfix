import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";

// ---------- Conversion engine (records every step) ----------

const PREC = { "^": 4, "*": 3, "/": 3, "+": 2, "-": 2 };
const RIGHT_ASSOC = { "^": true };

function isOperand(ch) {
  return /[A-Za-z0-9]/.test(ch);
}
function isOperator(ch) {
  return ch in PREC;
}
function tokenize(expr) {
  return expr.replace(/\s+/g, "").split("");
}

// Infix -> Postfix, recording each step
function infixToPostfixSteps(expr) {
  const tokens = tokenize(expr);
  const stack = [];
  const output = [];
  const steps = [];

  const snap = (action, detail, highlight) => {
    steps.push({
      action,
      detail,
      stack: [...stack],
      output: [...output],
      highlight: highlight ?? null,
    });
  };

  snap("start", `Scanning "${expr}" left to right.`);

  for (const tok of tokens) {
    if (isOperand(tok)) {
      output.push(tok);
      snap("operand", `'${tok}' is an operand — send straight to output.`, tok);
    } else if (tok === "(") {
      stack.push(tok);
      snap("push-paren", `'(' found — push to stack as a boundary marker.`, tok);
    } else if (tok === ")") {
      snap("close-paren-start", `')' found — pop operators to output until '(' appears.`, tok);
      while (stack.length && stack[stack.length - 1] !== "(") {
        const op = stack.pop();
        output.push(op);
        snap("pop-to-output", `Pop '${op}' from stack to output.`, op);
      }
      stack.pop(); // discard '('
      snap("discard-paren", `Discard the matching '(' — it did its job.`);
    } else if (isOperator(tok)) {
      snap(
        "operator-start",
        `'${tok}' is an operator. Compare its precedence with the stack top.`,
        tok
      );
      while (
        stack.length &&
        stack[stack.length - 1] !== "(" &&
        (PREC[stack[stack.length - 1]] > PREC[tok] ||
          (PREC[stack[stack.length - 1]] === PREC[tok] && !RIGHT_ASSOC[tok]))
      ) {
        const op = stack.pop();
        output.push(op);
        snap(
          "pop-to-output",
          `Stack top '${op}' has ${
            PREC[op] > PREC[tok] ? "higher" : "equal (left-assoc)"
          } precedence — pop it to output.`,
          op
        );
      }
      stack.push(tok);
      snap("push-operator", `Push '${tok}' onto the stack.`, tok);
    }
  }

  snap("drain-start", `End of input — pop all remaining operators to output.`);
  while (stack.length) {
    const op = stack.pop();
    output.push(op);
    snap("pop-to-output", `Pop '${op}' from stack to output.`, op);
  }

  snap("done", `Done. Postfix result: ${output.join(" ")}`);
  return steps;
}

// Infix -> Prefix: reverse expr (swap parens), run adapted postfix (pop only on strictly greater precedence), then reverse output
function infixToPrefixSteps(expr) {
  const tokens = tokenize(expr);
  const reversed = [...tokens]
    .reverse()
    .map((t) => (t === "(" ? ")" : t === ")" ? "(" : t));

  const stack = [];
  const output = [];
  const steps = [];

  const snap = (action, detail, highlight) => {
    steps.push({
      action,
      detail,
      stack: [...stack],
      output: [...output],
      highlight: highlight ?? null,
    });
  };

  snap(
    "start",
    `Reverse "${expr}" → "${reversed.join(
      ""
    )}" (swap every '(' and ')'), then scan left to right.`
  );

  for (const tok of reversed) {
    if (isOperand(tok)) {
      output.push(tok);
      snap("operand", `'${tok}' is an operand — send straight to output.`, tok);
    } else if (tok === "(") {
      stack.push(tok);
      snap("push-paren", `'(' found — push to stack as a boundary marker.`, tok);
    } else if (tok === ")") {
      snap("close-paren-start", `')' found — pop operators to output until '(' appears.`, tok);
      while (stack.length && stack[stack.length - 1] !== "(") {
        const op = stack.pop();
        output.push(op);
        snap("pop-to-output", `Pop '${op}' from stack to output.`, op);
      }
      stack.pop();
      snap("discard-paren", `Discard the matching '(' — it did its job.`);
    } else if (isOperator(tok)) {
      snap(
        "operator-start",
        `'${tok}' is an operator. On the reversed scan, only pop when the stack top has STRICTLY higher precedence (this preserves left-associativity after we reverse back).`,
        tok
      );
      while (
        stack.length &&
        stack[stack.length - 1] !== "(" &&
        PREC[stack[stack.length - 1]] > PREC[tok]
      ) {
        const op = stack.pop();
        output.push(op);
        snap(
          "pop-to-output",
          `Stack top '${op}' has strictly higher precedence — pop it to output.`,
          op
        );
      }
      stack.push(tok);
      snap("push-operator", `Push '${tok}' onto the stack.`, tok);
    }
  }

  snap("drain-start", `End of reversed input — pop all remaining operators to output.`);
  while (stack.length) {
    const op = stack.pop();
    output.push(op);
    snap("pop-to-output", `Pop '${op}' from stack to output.`, op);
  }

  const finalPrefix = [...output].reverse().join(" ");
  snap(
    "done",
    `Reverse the output tape to get the final prefix result: ${finalPrefix}`
  );
  return steps;
}

// ---------- UI ----------

const EXAMPLES = ["A+B*C-D", "(A+B)*(C-D)", "A^B^C", "A+B*(C-D)/E"];

function Chip({ children, tone = "default", active = false }) {
  const tones = {
    default: { bg: "#161b22", border: "#30363d", color: "#c9d1d9" },
    operand: { bg: "#0d2818", border: "#238636", color: "#7ee787" },
    operator: { bg: "#2d1c05", border: "#9e6a03", color: "#f0883e" },
    paren: { bg: "#1c1030", border: "#8957e5", color: "#d2a8ff" },
  };
  const t = tones[tone] || tones.default;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 34,
        height: 34,
        padding: "0 8px",
        borderRadius: 6,
        border: `1.5px solid ${active ? "#39d353" : t.border}`,
        background: active ? "#0f3d22" : t.bg,
        color: active ? "#39d353" : t.color,
        fontFamily: "'JetBrains Mono', monospace",
        fontWeight: 600,
        fontSize: 15,
        boxShadow: active ? "0 0 0 3px rgba(57,211,83,0.15)" : "none",
        transition: "all 180ms ease",
      }}
    >
      {children}
    </span>
  );
}

function tokenTone(tok) {
  if (isOperator(tok)) return "operator";
  if (tok === "(" || tok === ")") return "paren";
  return "operand";
}

function StackTower({ stack, highlight, justPopped }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        minHeight: 320,
      }}
    >
      <div
        style={{
          fontSize: 11,
          letterSpacing: "0.12em",
          color: "#8b949e",
          textTransform: "uppercase",
          marginBottom: 4,
        }}
      >
        Stack (LIFO — top on top)
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column-reverse",
          gap: 6,
          minHeight: 260,
          width: 90,
          border: "1.5px dashed #30363d",
          borderTop: "none",
          borderRadius: "0 0 8px 8px",
          padding: "8px 8px 4px",
          justifyContent: "flex-start",
          position: "relative",
        }}
      >
        {stack.length === 0 && (
          <div
            style={{
              position: "absolute",
              bottom: 12,
              left: 0,
              right: 0,
              textAlign: "center",
              color: "#484f58",
              fontSize: 12,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            empty
          </div>
        )}
        {stack.map((tok, i) => {
          const isTop = i === stack.length - 1;
          return (
            <div
              key={i}
              style={{
                animation: isTop ? "slideIn 220ms ease" : "none",
              }}
            >
              <Chip tone={tokenTone(tok)} active={isTop && highlight === tok}>
                {tok}
              </Chip>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: "#484f58" }}>base of stack</div>
    </div>
  );
}

function OutputTape({ output, mode }) {
  return (
    <div style={{ flex: 1 }}>
      <div
        style={{
          fontSize: 11,
          letterSpacing: "0.12em",
          color: "#8b949e",
          textTransform: "uppercase",
          marginBottom: 12,
        }}
      >
        Output tape {mode === "prefix" && "(will be reversed at the end)"}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          minHeight: 48,
          padding: 12,
          border: "1.5px solid #21262d",
          borderRadius: 8,
          background: "#0a0d12",
        }}
      >
        {output.length === 0 && (
          <span style={{ color: "#484f58", fontSize: 13, fontFamily: "'JetBrains Mono', monospace" }}>
            —
          </span>
        )}
        {output.map((tok, i) => (
          <div key={i} style={{ animation: "popIn 200ms ease" }}>
            <Chip tone={tokenTone(tok)}>{tok}</Chip>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StackVisualizer() {
  const [expr, setExpr] = useState("A+B*C-D");
  const [inputVal, setInputVal] = useState("A+B*C-D");
  const [mode, setMode] = useState("postfix");
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const steps = useMemo(() => {
    try {
      setError(null);
      const clean = expr.replace(/\s+/g, "");
      if (!clean) return [];
      if (!/^[A-Za-z0-9()+\-*/^]+$/.test(clean)) {
        throw new Error("Use only letters, digits, + - * / ^ and parentheses.");
      }
      return mode === "postfix" ? infixToPostfixSteps(clean) : infixToPrefixSteps(clean);
    } catch (e) {
      setError(e.message);
      return [];
    }
  }, [expr, mode]);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [expr, mode]);

  useEffect(() => {
    if (playing && stepIdx < steps.length - 1) {
      intervalRef.current = setTimeout(() => setStepIdx((i) => i + 1), 900);
    } else if (playing && stepIdx >= steps.length - 1) {
      setPlaying(false);
    }
    return () => clearTimeout(intervalRef.current);
  }, [playing, stepIdx, steps.length]);

  const current = steps[stepIdx] || { stack: [], output: [], detail: "", highlight: null };

  const finalResult = useMemo(() => {
    if (!steps.length) return "";
    const last = steps[steps.length - 1];
    if (mode === "postfix") return last.output.join(" ");
    return [...last.output].reverse().join(" ");
  }, [steps, mode]);

  const displayOutput =
    mode === "prefix" && stepIdx === steps.length - 1 && steps.length
      ? [...current.output].reverse()
      : current.output;

  const submitExpr = useCallback(() => {
    if (inputVal.trim()) setExpr(inputVal.trim());
  }, [inputVal]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0d1117",
        color: "#c9d1d9",
        fontFamily: "'JetBrains Mono', 'Courier New', monospace",
        padding: "32px 20px 60px",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        @keyframes slideIn {
          from { transform: translateY(-14px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes popIn {
          from { transform: scale(0.7); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .btn {
          background: #21262d;
          border: 1px solid #30363d;
          color: #c9d1d9;
          padding: 8px 14px;
          border-radius: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .btn:hover { border-color: #58a6ff; color: #58a6ff; }
        .btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .btn.primary {
          background: #238636;
          border-color: #2ea043;
          color: #fff;
        }
        .btn.primary:hover { background: #2ea043; color: #fff; }
        input[type=text]:focus { outline: none; border-color: #39d353 !important; }
      `}</style>

      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.14em", color: "#39d353", textTransform: "uppercase", marginBottom: 6 }}>
            $ stack_trace --visualize
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, color: "#f0f6fc" }}>
            Infix → {mode === "postfix" ? "Postfix" : "Prefix"} Converter
          </h1>
          <p style={{ color: "#8b949e", fontSize: 13.5, marginTop: 6, lineHeight: 1.5 }}>
            Step through the exact stack operations the algorithm performs, one token at a time.
          </p>
        </div>

        {/* Input row */}
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitExpr()}
            placeholder="e.g. A+B*(C-D)"
            style={{
              flex: 1,
              background: "#0a0d12",
              border: "1.5px solid #30363d",
              borderRadius: 6,
              padding: "10px 12px",
              color: "#f0f6fc",
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
            }}
          />
          <button className="btn primary" onClick={submitExpr}>
            Trace
          </button>
        </div>

        {/* Examples + mode toggle */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22, alignItems: "center" }}>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              className="btn"
              style={{ fontSize: 12 }}
              onClick={() => {
                setInputVal(ex);
                setExpr(ex);
              }}
            >
              {ex}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", background: "#161b22", borderRadius: 6, padding: 3, border: "1px solid #30363d" }}>
            {["postfix", "prefix"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  border: "none",
                  padding: "6px 14px",
                  borderRadius: 4,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: mode === m ? "#39d353" : "transparent",
                  color: mode === m ? "#0d1117" : "#8b949e",
                  transition: "all 150ms ease",
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div style={{ color: "#f85149", fontSize: 13, marginBottom: 16 }}>⚠ {error}</div>
        )}

        {steps.length > 0 && (
          <>
            {/* Original expression tokens */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 24 }}>
              {tokenize(expr).map((tok, i) => (
                <Chip key={i} tone={tokenTone(tok)}>
                  {tok}
                </Chip>
              ))}
            </div>

            {/* Stage */}
            <div
              style={{
                display: "flex",
                gap: 28,
                background: "#0d1117",
                border: "1px solid #21262d",
                borderRadius: 10,
                padding: "22px 22px 18px",
                marginBottom: 16,
              }}
            >
              <StackTower stack={current.stack} highlight={current.highlight} />
              <OutputTape output={displayOutput} mode={mode} />
            </div>

            {/* Step explanation */}
            <div
              style={{
                background: "#0f3d22",
                border: "1px solid #238636",
                borderRadius: 8,
                padding: "12px 16px",
                fontSize: 13.5,
                color: "#7ee787",
                marginBottom: 16,
                minHeight: 20,
                lineHeight: 1.5,
              }}
            >
              {current.detail}
            </div>

            {/* Controls */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <button
                className="btn"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx(0)}
              >
                ⏮ first
              </button>
              <button
                className="btn"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                ◀ back
              </button>
              <button
                className="btn primary"
                onClick={() => setPlaying((p) => !p)}
                disabled={stepIdx >= steps.length - 1 && !playing}
              >
                {playing ? "⏸ pause" : "▶ play"}
              </button>
              <button
                className="btn"
                disabled={stepIdx >= steps.length - 1}
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              >
                next ▶
              </button>
              <button
                className="btn"
                disabled={stepIdx >= steps.length - 1}
                onClick={() => setStepIdx(steps.length - 1)}
              >
                last ⏭
              </button>
              <div style={{ flex: 1 }} />
              <span style={{ fontSize: 12, color: "#8b949e" }}>
                step {stepIdx + 1} / {steps.length}
              </span>
            </div>

            {/* Scrubber */}
            <input
              type="range"
              min={0}
              max={steps.length - 1}
              value={stepIdx}
              onChange={(e) => {
                setPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              style={{ width: "100%", accentColor: "#39d353", marginBottom: 24 }}
            />

            {/* Result */}
            <div
              style={{
                border: "1.5px solid #39d353",
                borderRadius: 8,
                padding: "14px 18px",
                background: "#0a0d12",
              }}
            >
              <div style={{ fontSize: 11, color: "#8b949e", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
                Final {mode}
              </div>
              <div style={{ fontSize: 19, fontWeight: 700, color: "#39d353", fontFamily: "'JetBrains Mono', monospace" }}>
                {finalResult}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
