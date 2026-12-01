"use client";
import React from "react";
import type { AttackTraceEvent } from "@/components/dashboard/IncidentReportLayout";

interface Props {
  attackTrace: AttackTraceEvent[];
  attackUrlsHidden: boolean;
  email?: string;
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

function EdgeConnector({ meta, offsetUp }: { meta: { label: string; color: string; icon: React.ReactNode }; offsetUp?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, margin: offsetUp ? "0 2px 18px" : "0 2px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 3 }}>
        {meta.icon}
        <span style={{ fontSize: 10, color: meta.color, whiteSpace: "nowrap" }}>{meta.label}</span>
      </div>
      <svg width="34" height="10" viewBox="0 0 34 10" style={{ flexShrink: 0 }}>
        <line x1="1" y1="5" x2="27" y2="5" stroke="#d4d4d8" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
        <path d="M24 1.5l4 3.5-4 3.5" fill="none" stroke="#d4d4d8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function EntityNode({ kind, text, hidden }: { kind: "host" | "file" | "unknown"; text: string; hidden: boolean }) {
  const color = hidden ? "#a1a1aa" : "#18181b";
  const icon = kind === "file" ? <FileIcon color={hidden ? "#a1a1aa" : "#52525b"} /> : <GlobeIcon color={hidden ? "#a1a1aa" : "#2563eb"} />;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, flexShrink: 0,
      background: hidden ? "#fafafa" : "#f7f7f8", border: `1px dashed ${hidden ? "#e4e4e7" : "transparent"}`,
    }}>
      {icon}
      <span style={{ fontSize: 11.5, fontWeight: 600, color, fontStyle: hidden ? "italic" : "normal", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}

export default function AttackGraphView({ attackTrace, attackUrlsHidden, email }: Props) {
  const events = (attackTrace || []).filter(e => e.kind !== "detection").sort((a, b) => a.traceOrder - b.traceOrder);

  if (events.length === 0) {
    return (
      <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>
        No trace recorded for this detection.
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

  return (
    <div>
      <div style={{ fontSize: 11, color: "#a1a1aa", marginBottom: 18 }}>
        The sequence of events that led to this block, reconstructed from the browser extension&apos;s local activity log.
      </div>

      <div style={{ overflowX: "auto", paddingBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 0, minWidth: "max-content" }}>
          {/* Identity node */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, width: 92 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", border: "2px solid #2563eb33", background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <PersonIcon />
            </div>
            {email && <div style={{ fontSize: 9.5, color: "#52525b", marginTop: 5, textAlign: "center", wordBreak: "break-all", lineHeight: 1.3 }}>{email}</div>}
          </div>

          {events.map((ev, i) => {
            const meta = EDGE_META[ev.kind] ?? { ...DEFAULT_EDGE, label: ev.kind };
            const node = nodeFromUrl(ev.url, attackUrlsHidden);
            return (
              <React.Fragment key={i}>
                <EdgeConnector meta={meta} offsetUp={i % 2 === 1} />
                <EntityNode kind={node.kind} text={node.text} hidden={attackUrlsHidden} />
              </React.Fragment>
            );
          })}

          {/* Terminal Block node */}
          <EdgeConnector meta={{ label: blockEdgeLabel, color: "#71717a", icon: null }} offsetUp={events.length % 2 === 1} />
          <div style={{
            display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, flexShrink: 0,
            background: "#fef2f2", border: "1px solid #dc2626",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#dc2626" strokeWidth="1.8"/><path d="M5.5 5.5l13 13" stroke="#dc2626" strokeWidth="1.8"/></svg>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#dc2626" }}>Block</span>
          </div>
        </div>
      </div>

      {lastTime && <div style={{ fontSize: 10.5, color: "#a1a1aa", marginTop: 16 }}>{lastTime}</div>}
      {attackUrlsHidden && (
        <div style={{ marginTop: 6, fontSize: 10.5, color: "#a1a1aa" }}>
          URLs on this trace are hidden by your organization&apos;s privacy setting.
        </div>
      )}
    </div>
  );
}
