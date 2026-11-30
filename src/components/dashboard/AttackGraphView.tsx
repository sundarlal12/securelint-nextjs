"use client";
import React from "react";
import type { AttackTraceEvent } from "@/components/dashboard/IncidentReportLayout";

interface Props {
  attackTrace: AttackTraceEvent[];
  attackUrlsHidden: boolean;
}

const KIND_META: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  navigation: {
    label: "Navigation", color: "#2563eb", bg: "#eff6ff",
    icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2a10 10 0 100 20 10 10 0 000-20z" stroke="#2563eb" strokeWidth="1.8"/><path d="M15 9l-2 6-6 2 2-6 6-2z" fill="#2563eb"/></svg>,
  },
  redirect: {
    label: "Redirect", color: "#b45309", bg: "#fffbeb",
    icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 12h13M13 6l6 6-6 6" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  },
  click: {
    label: "Click", color: "#52525b", bg: "#f7f7f8",
    icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M9 3l10 10-4 1 3 6-2 1-3-6-3 3V3z" fill="#52525b"/></svg>,
  },
  typed: {
    label: "Typed", color: "#52525b", bg: "#f7f7f8",
    icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="2" y="6" width="20" height="12" rx="2" stroke="#52525b" strokeWidth="1.8"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" stroke="#52525b" strokeWidth="1.8" strokeLinecap="round"/></svg>,
  },
  download: {
    label: "Download", color: "#c2410c", bg: "#fff7ed",
    icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" stroke="#c2410c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  },
};

const DEFAULT_META = { label: "Event", color: "#52525b", bg: "#f7f7f8", icon: null as React.ReactNode };

function Arrow() {
  return (
    <svg width="22" height="14" viewBox="0 0 22 14" style={{ flexShrink: 0 }}>
      <line x1="1" y1="7" x2="17" y2="7" stroke="#d4d4d8" strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M14 3l4 4-4 4" fill="none" stroke="#d4d4d8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function filenameFromUrl(url?: string): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop();
    return last || u.hostname;
  } catch {
    return url.length > 28 ? url.slice(0, 26) + "…" : url;
  }
}

export default function AttackGraphView({ attackTrace, attackUrlsHidden }: Props) {
  const nodes = (attackTrace || []).filter(e => e.kind !== "detection").sort((a, b) => a.traceOrder - b.traceOrder);

  if (nodes.length === 0) {
    return (
      <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>
        No trace recorded for this detection.
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 11, color: "#a1a1aa", marginBottom: 14 }}>
        The sequence of events that led to this block, reconstructed from the browser extension&apos;s local activity log.
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, rowGap: 18 }}>
        {nodes.map((ev, i) => {
          const meta = KIND_META[ev.kind] ?? { ...DEFAULT_META, label: ev.kind };
          const fname = ev.url ? filenameFromUrl(ev.url) : "";
          let when = "";
          try { when = new Date(ev.eventTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch { /* ignore */ }
          return (
            <React.Fragment key={i}>
              <div style={{
                minWidth: 118, maxWidth: 150, padding: "9px 10px", borderRadius: 10,
                background: meta.bg, border: `1px solid ${meta.color}33`,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  {meta.icon}
                  <span style={{ fontSize: 10, fontWeight: 700, color: meta.color, textTransform: "uppercase", letterSpacing: 0.3 }}>{meta.label}</span>
                </div>
                <div style={{ fontSize: 10.5, color: "#18181b", wordBreak: "break-word", lineHeight: 1.35 }}>
                  {ev.url ? fname : attackUrlsHidden ? <span style={{ color: "#a1a1aa", fontStyle: "italic" }}>(hidden)</span> : "—"}
                </div>
                {when && <div style={{ fontSize: 8.5, color: "#a1a1aa", marginTop: 3 }}>{when}</div>}
              </div>
              <Arrow />
            </React.Fragment>
          );
        })}
        {/* Terminal node — every traced incident ends in a block by definition */}
        <div style={{
          minWidth: 90, padding: "9px 14px", borderRadius: 10,
          background: "#fef2f2", border: "1px solid #dc262655",
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#dc2626" strokeWidth="1.8"/><path d="M5.5 5.5l13 13" stroke="#dc2626" strokeWidth="1.8"/></svg>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#dc2626" }}>Block</span>
        </div>
      </div>
      {attackUrlsHidden && (
        <div style={{ marginTop: 16, fontSize: 10.5, color: "#a1a1aa" }}>
          URLs on this trace are hidden by your organization&apos;s privacy setting.
        </div>
      )}
    </div>
  );
}
