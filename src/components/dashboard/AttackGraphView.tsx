"use client";
import React, { useLayoutEffect, useRef, useState } from "react";
import type { AttackTraceEvent, BrowserInfo } from "@/components/dashboard/IncidentReportLayout";
import { EmptyBoxIcon } from "@/components/dashboard/CardLoader";

interface Props {
  attackTrace: AttackTraceEvent[];
  attackUrlsHidden: boolean;
  email?: string;
  browserInfo?: BrowserInfo;
}

// Edge verb -> icon + color. The VERB lives on the connector, not the node —
// a node is always an entity (the person, a domain, a file), the edge
// between two nodes is always an action (typed/clicked/downloaded/...).
const EDGE_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  navigation: {
    label: "navigation", color: "#2563eb",
    icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#2563eb" strokeWidth="2"/><path d="M15 9l-2 6-6 2 2-6 6-2z" fill="#2563eb"/></svg>,
  },
  redirect: {
    label: "redirect", color: "#b45309",
    icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M4 12h13M13 6l6 6-6 6" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  },
  click: {
    label: "click", color: "#52525b",
    icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M9 3l10 10-4 1 3 6-2 1-3-6-3 3V3z" fill="#52525b"/></svg>,
  },
  typed: {
    label: "typed", color: "#52525b",
    icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><rect x="2" y="6" width="20" height="12" rx="2" stroke="#52525b" strokeWidth="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" stroke="#52525b" strokeWidth="2" strokeLinecap="round"/></svg>,
  },
  download: {
    label: "download", color: "#c2410c",
    icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  },
};
const DEFAULT_EDGE = { label: "event", color: "#71717a", icon: null as React.ReactNode };

function GlobeIcon({ color }: { color: string }) {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.6"/><path d="M3 12h18M12 3c2.5 2.5 2.5 15.5 0 18M12 3c-2.5 2.5-2.5 15.5 0 18" stroke={color} strokeWidth="1.6"/></svg>;
}
function FileIcon({ color }: { color: string }) {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M6 2h9l5 5v15H6V2z" stroke={color} strokeWidth="1.6" strokeLinejoin="round"/><path d="M14 2v5h5" stroke={color} strokeWidth="1.6" strokeLinejoin="round"/></svg>;
}
function PersonIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="8" r="4" stroke="#2563eb" strokeWidth="1.8"/>
      <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" stroke="#2563eb" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}

// A node's target comes from the EVENT the incoming edge represents — e.g.
// in `identity --typed--> ev[0].url --click--> ev[1].url --download--> ev[2].url`,
// ev[0].url is the node that "typed" led to, not the thing "typed" happened on.
function nodeFromUrl(url: string | undefined, hidden: boolean): { kind: "host" | "file" | "unknown"; text: string } {
  if (hidden) return { kind: "unknown", text: "(hidden)" };
  if (!url) return { kind: "unknown", text: "resource" };
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop();
    // A path segment with a file-looking extension (not just a route) reads as a file node.
    if (last && /\.[a-z0-9]{2,5}$/i.test(last) && !/\.(html?|php|aspx?)$/i.test(last)) {
      return { kind: "file", text: last };
    }
    return { kind: "host", text: u.hostname };
  } catch {
    return { kind: "unknown", text: url.length > 24 ? url.slice(0, 22) + "…" : url };
  }
}

function EntityNode({ kind, text, hidden }: { kind: "host" | "file" | "unknown"; text: string; hidden: boolean }) {
  const color = hidden ? "#a1a1aa" : "#18181b";
  const icon = kind === "file" ? <FileIcon color={hidden ? "#a1a1aa" : "#52525b"} /> : <GlobeIcon color={hidden ? "#a1a1aa" : "#2563eb"} />;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, flexShrink: 0,
      background: hidden ? "#fafafa" : "#f7f7f8", border: `1px dashed ${hidden ? "#e4e4e7" : "transparent"}`,
      boxShadow: "0 1px 2px rgba(16,17,20,0.05)",
    }}>
      {icon}
      <span style={{ fontSize: 11.5, fontWeight: 600, color, fontStyle: hidden ? "italic" : "normal", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}

function ToolbarBtn({ onClick, title, active, children }: { onClick: () => void; title: string; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} style={{
      width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
      border: "1px solid #e4e4e7", background: active ? "#eff6ff" : "#ffffff", borderRadius: 6,
      color: active ? "#2563eb" : "#52525b", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0,
    }}>
      {children}
    </button>
  );
}

// Diagonal "staircase" step between consecutive nodes — matches the reference layout.
const STEP_X = 210;
const STEP_Y = 78;
const PAD_X = 70;
const PAD_Y = 60;

export default function AttackGraphView({ attackTrace, attackUrlsHidden, email, browserInfo }: Props) {
  const rawEvents = (attackTrace || []).filter(e => e.kind !== "detection").sort((a, b) => a.traceOrder - b.traceOrder);
  // Collapse consecutive events that are the same action on the same target
  // (e.g. several rapid "click" entries logged for one interaction on the
  // same page) into a single node — without this, the chain shows the same
  // "www.youtube.com — click" step repeated several times in a row, which
  // adds no information and makes the graph look broken rather than like a
  // real attack chain.
  const events = rawEvents.filter((ev, i) => {
    if (i === 0) return true;
    const prev = rawEvents[i - 1];
    return !(ev.kind === prev.kind && ev.url === prev.url);
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 16, y: 16 });
  const [locked, setLocked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const arrowId = React.useId();

  const nodeCount = events.length + 2; // identity + one per event + terminal Block
  const contentW = PAD_X * 2 + (nodeCount - 1) * STEP_X;
  const contentH = PAD_Y * 2 + (nodeCount - 1) * STEP_Y;

  function fitView() {
    const el = containerRef.current;
    if (!el) return;
    const cw = el.clientWidth - 20;
    const ch = el.clientHeight - 20;
    const s = Math.max(0.35, Math.min(1, cw / contentW, ch / contentH));
    setScale(Number(s.toFixed(2)));
    setPan({ x: 16, y: 16 });
  }

  // useLayoutEffect (not useEffect) so the fit scale is computed and applied
  // before the browser paints — the canvas never flashes at scale 1 first.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { fitView(); }, [events.length]);

  function onPointerDown(e: React.PointerEvent) {
    if (locked) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
    setDragging(true);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    setPan({ x: dragRef.current.panX + (e.clientX - dragRef.current.startX), y: dragRef.current.panY + (e.clientY - dragRef.current.startY) });
  }
  function onPointerUp() { dragRef.current = null; setDragging(false); }

  if (events.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 160, padding: "24px 16px" }}>
        <EmptyBoxIcon />
        <span style={{ fontSize: 12, color: "#a1a1aa", textAlign: "center" }}>No trace recorded for this detection.</span>
      </div>
    );
  }

  const lastKind = events[events.length - 1]?.kind;
  const blockEdgeLabel = lastKind === "download" ? "policy:file.download" : "policy:block";

  let lastTime = "";
  try {
    lastTime = new Date(events[events.length - 1].eventTimestamp).toLocaleString([], {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
  } catch { /* ignore */ }

  // Node + edge specs, left to right in trace order.
  type NodeSpec = { type: "identity" | "entity" | "block"; kind?: "host" | "file" | "unknown"; text?: string };
  const nodes: NodeSpec[] = [
    { type: "identity" },
    ...events.map(ev => {
      const n = nodeFromUrl(ev.url, attackUrlsHidden);
      return { type: "entity" as const, kind: n.kind, text: n.text };
    }),
    { type: "block" },
  ];
  const edges = [
    ...events.map(ev => EDGE_META[ev.kind] ?? { ...DEFAULT_EDGE, label: ev.kind }),
    { label: blockEdgeLabel, color: "#71717a", icon: null as React.ReactNode },
  ];
  const positions = nodes.map((_, i) => ({ x: PAD_X + i * STEP_X, y: PAD_Y + i * STEP_Y }));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
        <div style={{ fontSize: 11, color: "#a1a1aa" }}>
          The sequence of events that led to this block, reconstructed from the browser extension&apos;s local activity log.
        </div>
        {browserInfo && (browserInfo.browserName || browserInfo.os || browserInfo.viewportWidth) && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: "#71717a", whiteSpace: "nowrap" }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="13" rx="1.5" stroke="#a1a1aa" strokeWidth="1.6"/><path d="M8 20h8M12 17v3" stroke="#a1a1aa" strokeWidth="1.6" strokeLinecap="round"/></svg>
            <span>
              {[
                browserInfo.browserName && browserInfo.browserVersion ? `${browserInfo.browserName} ${browserInfo.browserVersion}` : browserInfo.browserName,
                browserInfo.os,
                browserInfo.viewportWidth && browserInfo.viewportHeight ? `${browserInfo.viewportWidth}×${browserInfo.viewportHeight}` : null,
              ].filter(Boolean).join(" · ")}
            </span>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        style={{
          position: "relative", height: 480, border: "1px solid #ededf0", borderRadius: 10,
          background: "#ffffff", backgroundImage: "radial-gradient(#eeeef0 1px, transparent 1px)",
          backgroundSize: "20px 20px", overflow: "hidden",
        }}
      >
        <div
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp}
          style={{ position: "absolute", inset: 0, cursor: locked ? "default" : dragging ? "grabbing" : "grab" }}
        >
          <div style={{
            position: "absolute", left: 0, top: 0, width: contentW, height: contentH,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transformOrigin: "0 0",
          }}>
            <svg width={contentW} height={contentH} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
              <defs>
                <marker id={arrowId} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0L8 4L0 8z" fill="#d4d4d8" />
                </marker>
              </defs>
              {positions.slice(0, -1).map((p, i) => {
                const p2 = positions[i + 1];
                return (
                  <line key={i} x1={p.x} y1={p.y} x2={p2.x} y2={p2.y}
                    stroke="#d4d4d8" strokeWidth={1.6} strokeDasharray="2.5 3.5" markerEnd={`url(#${arrowId})`} />
                );
              })}
            </svg>

            {edges.map((meta, i) => {
              const p = positions[i], p2 = positions[i + 1];
              const mx = (p.x + p2.x) / 2, my = (p.y + p2.y) / 2;
              return (
                <div key={i} style={{
                  position: "absolute", left: mx, top: my - 16, transform: "translate(-50%,-50%)",
                  display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap", background: "#ffffffcc",
                  padding: "1px 4px", borderRadius: 4,
                }}>
                  {meta.icon}
                  <span style={{ fontSize: 10.5, color: meta.color }}>{meta.label}</span>
                </div>
              );
            })}

            {nodes.map((n, i) => {
              const p = positions[i];
              if (n.type === "identity") {
                return (
                  <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", width: 130 }}>
                    <div style={{ width: 42, height: 42, borderRadius: "50%", border: "2px solid #2563eb33", background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <PersonIcon />
                    </div>
                    {email && <div style={{ fontSize: 9.5, color: "#52525b", marginTop: 5, textAlign: "center", wordBreak: "break-all", lineHeight: 1.3 }}>{email}</div>}
                  </div>
                );
              }
              if (n.type === "block") {
                return (
                  <div key={i} style={{
                    position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)",
                    display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8,
                    background: "#fef2f2", border: "1px solid #dc2626", whiteSpace: "nowrap",
                  }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#dc2626" strokeWidth="1.8"/><path d="M5.5 5.5l13 13" stroke="#dc2626" strokeWidth="1.8"/></svg>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#dc2626" }}>Block</span>
                  </div>
                );
              }
              return (
                <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)" }}>
                  <EntityNode kind={n.kind!} text={n.text!} hidden={attackUrlsHidden} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Zoom / pan toolbar — bottom-left, matching the reference canvas controls */}
        <div style={{ position: "absolute", left: 10, bottom: 10, display: "flex", flexDirection: "column", gap: 4 }}>
          <ToolbarBtn title="Zoom in" onClick={() => setScale(s => Math.min(2.2, Number((s * 1.2).toFixed(2))))}>+</ToolbarBtn>
          <ToolbarBtn title="Zoom out" onClick={() => setScale(s => Math.max(0.3, Number((s * 0.83).toFixed(2))))}>−</ToolbarBtn>
          <ToolbarBtn title="Fit to screen" onClick={fitView}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </ToolbarBtn>
          <ToolbarBtn title={locked ? "Unlock panning" : "Lock panning"} active={locked} onClick={() => setLocked(l => !l)}>
            {locked ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="9" rx="1.5" stroke="#2563eb" strokeWidth="2"/><path d="M8 11V7a4 4 0 018 0v4" stroke="#2563eb" strokeWidth="2"/></svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="9" rx="1.5" stroke="#52525b" strokeWidth="2"/><path d="M8 11V7a4 4 0 017.5-2" stroke="#52525b" strokeWidth="2"/></svg>
            )}
          </ToolbarBtn>
        </div>

        <div style={{ position: "absolute", right: 10, bottom: 10, fontSize: 10.5, color: "#a1a1aa", background: "#ffffffcc", padding: "4px 9px", borderRadius: 20, border: "1px solid #ededf0" }}>
          Left to Right
        </div>
      </div>

      {lastTime && <div style={{ fontSize: 10.5, color: "#a1a1aa", marginTop: 10 }}>{lastTime}</div>}
      {attackUrlsHidden && (
        <div style={{ marginTop: 6, fontSize: 10.5, color: "#a1a1aa" }}>
          URLs on this trace are hidden by your organization&apos;s privacy setting.
        </div>
      )}
    </div>
  );
}
