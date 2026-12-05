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

// Which OS the identity's browser session ran on — a small recognizable
// glyph beats repeating the "macOS"/"Windows" text that's already in the
// header line; a device without a known brand mark (Linux, Android, iOS,
// ChromeOS) gets a generic monitor glyph instead of a guessed logo.
function OsIcon({ os }: { os?: string }) {
  const o = (os || "").toLowerCase();
  if (!o) return null;
  if (o.includes("mac")) {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="#6b7280">
        <path d="M16.37 1.43c0 1.14-.49 2.27-1.18 3.08-.74.9-1.99 1.59-3.01 1.51-.12-1.14.44-2.33 1.15-3.06.78-.9 2.07-1.52 3.04-1.53zm4.56 16.44c-.66 1.52-1.47 3-2.66 4.42-1.1 1.3-2.19 2.57-3.9 2.6-1.63.03-2.16-.98-4.03-.98s-2.46.95-4.03.98c-1.7.03-3-1.45-4.1-2.74-2.23-2.61-3.94-7.36-1.64-10.57 1.14-1.59 3.18-2.6 5.38-2.63 1.62-.03 3.15 1.09 4.14 1.09.98 0 2.83-1.35 4.78-1.15.81.03 3.08.33 4.54 2.46-.12.07-2.71 1.58-2.68 4.72.03 3.75 3.29 5 3.33 5.02z"/>
      </svg>
    );
  }
  if (o.includes("win")) {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24">
        <rect x="2" y="3" width="9" height="9" fill="#00adef"/>
        <rect x="13" y="3" width="9" height="9" fill="#00adef"/>
        <rect x="2" y="14" width="9" height="9" fill="#00adef"/>
        <rect x="13" y="14" width="9" height="9" fill="#00adef"/>
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="4" width="18" height="13" rx="1.5" stroke="#6b7280" strokeWidth="1.8"/>
      <path d="M8 20h8M12 17v3" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round"/>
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

function EntityNode({ kind, text, hidden, repeatCount }: { kind: "host" | "file" | "unknown"; text: string; hidden: boolean; repeatCount?: number }) {
  const color = hidden ? "#a1a1aa" : "#18181b";
  // The real site favicon reads at a glance far better than a generic globe —
  // but never fetched when the URL is hidden by privacy settings (that would
  // leak the real hostname over the network even though the label says
  // "(hidden)"). Falls back to the globe glyph on load failure.
  const [faviconFailed, setFaviconFailed] = useState(false);
  const showFavicon = kind === "host" && !hidden && !faviconFailed;
  const icon = showFavicon
    ? (
      <img
        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(text)}&sz=32`}
        alt="" width={14} height={14} style={{ borderRadius: 3, flexShrink: 0 }}
        onError={() => setFaviconFailed(true)}
      />
    )
    : kind === "file" ? <FileIcon color={hidden ? "#a1a1aa" : "#52525b"} /> : <GlobeIcon color={hidden ? "#a1a1aa" : "#2563eb"} />;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, flexShrink: 0,
      background: hidden ? "#fafafa" : "#f7f7f8", border: `1px dashed ${hidden ? "#e4e4e7" : "transparent"}`,
      boxShadow: "0 1px 2px rgba(16,17,20,0.05)",
    }}>
      {icon}
      <span style={{ fontSize: 11.5, fontWeight: 600, color, fontStyle: hidden ? "italic" : "normal", whiteSpace: "nowrap" }}>{text}</span>
      {!!repeatCount && repeatCount > 1 && (
        <span style={{
          fontSize: 9.5, fontWeight: 700, color: "#2563eb", background: "#eff6ff", borderRadius: 10,
          padding: "1px 6px", whiteSpace: "nowrap",
        }}>×{repeatCount}</span>
      )}
    </div>
  );
}

function formatBytes(n?: number): string | null {
  if (!n || n <= 0) return null;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatEventTime(iso: string | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString([], {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
  } catch { return iso; }
}

// Compact clock-only time for the scrubber bar — the full date is already
// shown in "Started"/"Blocked" below the canvas, repeating it per-step here
// would just be noise.
function formatClockTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch { return "—"; }
}

type DetailRow = { label: string; value: string };

// A run of 5+ consecutive steps that are the same action on the same-looking
// target (e.g. repeated clicks around youtube.com) collapses into one node —
// see groupRepeats() below. The merged node keeps the first occurrence's
// data/timestamp and carries how many were folded in and when the run ended.
type DisplayEvent = AttackTraceEvent & { repeatCount?: number; repeatLastTimestamp?: string; repeatKinds?: [string, number][] };

function formatRepeatKinds(repeatKinds: [string, number][] | undefined): string {
  if (!repeatKinds?.length) return "";
  return repeatKinds.map(([kind, n]) => `${n}× ${kind}`).join(", ");
}

// Chrome's own classification of a navigation (webNavigation's transitionType)
// — human labels for the ones that actually show up on real pages.
const TRANSITION_TYPE_LABELS: Record<string, string> = {
  link: "Clicked a link",
  typed: "Typed into the address bar",
  auto_bookmark: "Opened from a bookmark",
  auto_toplevel: "Automatic top-level navigation",
  form_submit: "Form submission",
  reload: "Page reload",
  generated: "Address bar suggestion/search",
  keyword: "Search from the address bar",
  keyword_generated: "Search suggestion",
  manual_subframe: "Manual subframe navigation",
  automatic_subframe: "Automatic subframe navigation",
  start_page: "Browser start page",
};

// What an IT admin sees when they click a node — every field this kind of
// event actually carries. `typed` events never include the value itself
// (enforced upstream in content-scripts/attack-event-capture.js), so that's
// surfaced explicitly rather than left blank/confusing.
function eventDetailRows(ev: DisplayEvent, hidden: boolean): DetailRow[] {
  const d = (ev.details || {}) as Record<string, unknown>;
  const repeatRows: DetailRow[] = ev.repeatCount && ev.repeatCount > 1
    ? [
        { label: "Repeated", value: `${ev.repeatCount} times in a row (collapsed to keep the graph readable)` },
        { label: "Actions in this run", value: formatRepeatKinds(ev.repeatKinds) },
        { label: "Last of these at", value: formatEventTime(ev.repeatLastTimestamp) },
      ]
    : [];
  const urlRow = (label: string): DetailRow => ({ label, value: hidden ? "(hidden)" : (ev.url || "—") });
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  // CSS selector of the exact element — same idea as Push Security's per-event
  // selector capture (content-scripts/attack-event-capture.js computes it at
  // click/focus time); lets an admin re-locate the exact element, not just
  // "a button was clicked somewhere on the page".
  const selectorRow = (): DetailRow[] => {
    const selector = str(d.selector);
    return selector ? [{ label: "Element (CSS selector)", value: selector }] : [];
  };
  // How the browser actually got to this page — the referring page (if any)
  // plus Chrome's own classification of the navigation (typed/link/bookmark/
  // reload/...). Same two signals Push Security surfaces to connect "how did
  // the attacker reach there", not just where they ended up.
  const arrivalRows = (): DetailRow[] => {
    const r: DetailRow[] = [];
    const transitionType = str(d.transitionType);
    if (transitionType) r.push({ label: "Arrived via", value: TRANSITION_TYPE_LABELS[transitionType] || transitionType });
    const referrer = str(d.referrer);
    if (referrer) r.push({ label: "Referring page", value: hidden ? "(hidden)" : referrer });
    return r;
  };
  const rows: DetailRow[] = (() => {
    switch (ev.kind) {
      case "navigation":
        return [urlRow("Full URL"), ...arrivalRows()];
      case "redirect":
        return [urlRow("Redirected to"), ...arrivalRows()];
      case "click": {
        const r: DetailRow[] = [];
        const tag = str(d.tag); if (tag) r.push({ label: "Element clicked", value: tag.toUpperCase() });
        const text = str(d.text); if (text) r.push({ label: "Text", value: text });
        const host = str(d.hrefHost); if (host) r.push({ label: "Link target", value: host });
        r.push(...selectorRow());
        r.push(urlRow("Page URL"));
        return r;
      }
      case "typed": {
        const r: DetailRow[] = [];
        const fieldType = str(d.fieldType); if (fieldType) r.push({ label: "Field type", value: fieldType });
        r.push(...selectorRow());
        r.push(urlRow("Page URL"));
        r.push({ label: "Value typed", value: "Not recorded — privacy policy" });
        return r;
      }
      case "download": {
        const r: DetailRow[] = [];
        const filename = str(d.filename); if (filename) r.push({ label: "Filename", value: filename });
        const mime = str(d.mime); if (mime) r.push({ label: "File type", value: mime });
        const size = formatBytes(typeof d.fileSize === "number" ? d.fileSize : undefined); if (size) r.push({ label: "Size", value: size });
        const danger = str(d.danger); if (danger && danger !== "safe") r.push({ label: "Chrome danger flag", value: danger });
        const iocHash = str(d.iocHash); if (iocHash) r.push({ label: "SHA-256", value: iocHash });
        r.push(urlRow("Source URL"));
        return r;
      }
      default:
        return [urlRow("URL")];
    }
  })();
  return [...rows, ...repeatRows];
}

function NodeDetailPanel({ title, time, rows, onClose }: { title: string; time?: string; rows: DetailRow[]; onClose: () => void }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#18181b" }}>{title}</span>
        <button
          onClick={onClose} title="Close"
          style={{ border: "none", background: "none", cursor: "pointer", color: "#a1a1aa", fontSize: 16, lineHeight: 1, padding: 2 }}
        >×</button>
      </div>
      {time && (
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10.5, color: "#71717a", marginTop: 4 }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#a1a1aa" strokeWidth="1.6"/><path d="M12 7v5l3 3" stroke="#a1a1aa" strokeWidth="1.6" strokeLinecap="round"/></svg>
          {time}
        </div>
      )}
      <div style={{ marginTop: 9, display: "grid", gridTemplateColumns: "auto 1fr", rowGap: 6, columnGap: 12 }}>
        {rows.map((r, i) => (
          <React.Fragment key={i}>
            <span style={{ fontSize: 10.5, color: "#a1a1aa", whiteSpace: "nowrap" }}>{r.label}</span>
            <span style={{ fontSize: 11, color: "#3f3f46", wordBreak: "break-all" }}>{r.value}</span>
          </React.Fragment>
        ))}
      </div>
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

// A run of this many (or more) consecutive steps that land on the same
// displayed host/file — the action verb (click/navigation/download/...) can
// vary freely within the run — collapses into one node with a "×N" badge, so
// e.g. 9 clicks/navigations/redirects scattered across one noisy site don't
// each get their own node. Always computed against the REAL url (ignoring
// the hidden-urls privacy setting) so privacy mode never makes unrelated
// hosts look like one repeated host just because they all display as
// "(hidden)".
const REPEAT_COLLAPSE_THRESHOLD = 5;
function groupKey(ev: AttackTraceEvent): string {
  const n = nodeFromUrl(ev.url, false);
  return `${n.kind}::${n.text}`;
}
function groupRepeats(events: AttackTraceEvent[]): DisplayEvent[] {
  const out: DisplayEvent[] = [];
  let i = 0;
  while (i < events.length) {
    let j = i + 1;
    while (j < events.length && groupKey(events[j]) === groupKey(events[i])) j++;
    const runLength = j - i;
    if (runLength >= REPEAT_COLLAPSE_THRESHOLD) {
      const run = events.slice(i, j);
      const counts = new Map<string, number>();
      for (const e of run) counts.set(e.kind, (counts.get(e.kind) || 0) + 1);
      const repeatKinds = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      out.push({ ...events[i], repeatCount: runLength, repeatLastTimestamp: run[run.length - 1].eventTimestamp, repeatKinds });
    } else {
      for (let k = i; k < j; k++) out.push(events[k]);
    }
    i = j;
  }
  return out;
}

export default function AttackGraphView({ attackTrace, attackUrlsHidden, email, browserInfo }: Props) {
  const rawEvents = (attackTrace || []).filter(e => e.kind !== "detection").sort((a, b) => a.traceOrder - b.traceOrder);
  // Stage 1: collapse consecutive events that are the exact same action on
  // the exact same URL (e.g. several rapid "click" entries logged for one
  // interaction) — these carry zero extra information.
  const exactDeduped = rawEvents.filter((ev, i) => {
    if (i === 0) return true;
    const prev = rawEvents[i - 1];
    return !(ev.kind === prev.kind && ev.url === prev.url);
  });
  // Stage 2: collapse longer runs of same-action-same-looking-target steps
  // (different URLs on the same host, e.g. many clicks around one site) once
  // there are 5+ of them in a row, so the graph's length reflects the story
  // instead of ballooning with visually-identical nodes.
  const events = groupRepeats(exactDeduped);

  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 16, y: 16 });
  const [locked, setLocked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const arrowId = React.useId();
  const scrubTrackRef = useRef<HTMLDivElement>(null);
  const [scrubDragging, setScrubDragging] = useState(false);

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
  useLayoutEffect(() => { fitView(); setSelected(null); }, [attackTrace]);

  function onPointerDown(e: React.PointerEvent) {
    if (locked) return;
    // A press that starts on a node must not grab pointer capture here — doing
    // so redirects the browser's native click event to this pan layer instead
    // of the node, so the node's onClick never fires for a real mouse/touch
    // click (only for synthetic/dispatched clicks). Let it through untouched
    // so the node gets its own click normally; only drag-to-pan from empty
    // canvas space.
    if ((e.target as HTMLElement).closest("[data-graph-node]")) return;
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
  let firstTime = "";
  try {
    firstTime = new Date(events[0].eventTimestamp).toLocaleString([], {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
  } catch { /* ignore */ }

  // Node + edge specs, left to right in trace order.
  type NodeSpec = { type: "identity" | "entity" | "block"; kind?: "host" | "file" | "unknown"; text?: string; repeatCount?: number };
  const nodes: NodeSpec[] = [
    { type: "identity" },
    ...events.map(ev => {
      const n = nodeFromUrl(ev.url, attackUrlsHidden);
      return { type: "entity" as const, kind: n.kind, text: n.text, repeatCount: ev.repeatCount };
    }),
    { type: "block" },
  ];
  const edges = [
    ...events.map(ev => {
      const base = EDGE_META[ev.kind] ?? { ...DEFAULT_EDGE, label: ev.kind };
      if (!ev.repeatCount || ev.repeatCount <= 1) return base;
      // A collapsed run's verb is only meaningful to show bare ("click ×9")
      // when every step in it was the same action; a mixed run (clicks +
      // navigations + a download, say) gets a neutral "activity" label —
      // the exact breakdown is one click away in the detail panel.
      const uniformKind = ev.repeatKinds && ev.repeatKinds.length === 1;
      return uniformKind
        ? { ...base, label: `${base.label} ×${ev.repeatCount}` }
        : { ...DEFAULT_EDGE, label: `activity ×${ev.repeatCount}` };
    }),
    { label: blockEdgeLabel, color: "#71717a", icon: null as React.ReactNode },
  ];
  const positions = nodes.map((_, i) => ({ x: PAD_X + i * STEP_X, y: PAD_Y + i * STEP_Y }));

  // The detail panel is a popover anchored to the selected node's on-screen
  // position (not a block below the whole graph) — computed from the node's
  // content-space coordinates through the current pan/zoom, same as the node
  // itself is positioned, and flipped above/below so it stays inside the
  // fixed-height canvas instead of being clipped by its overflow:hidden.
  const canvasW = containerRef.current?.clientWidth || 640;
  const POPUP_W = Math.min(290, canvasW - 16);
  const CANVAS_H = 480;
  const POPUP_GAP = 14;
  const selPos = selected !== null ? positions[selected] : null;
  const popupAnchorX = selPos ? selPos.x * scale + pan.x : 0;
  const popupAnchorY = selPos ? selPos.y * scale + pan.y : 0;
  const popupOpensUpward = popupAnchorY > CANVAS_H * 0.55;
  const popupLeft = Math.max(8, Math.min(popupAnchorX - POPUP_W / 2, canvasW - POPUP_W - 8));
  const popupMaxH = popupOpensUpward
    ? Math.max(140, popupAnchorY - POPUP_GAP - 8)
    : Math.max(140, CANVAS_H - popupAnchorY - POPUP_GAP - 8);
  const popupArrowLeft = Math.max(10, Math.min(popupAnchorX - popupLeft - 7, POPUP_W - 24));

  // Scrubber — step through the trace chronologically. Every node gets a
  // timestamp (identity/block mirror the first/last event's own time, since
  // neither has one of its own), and scrubbing just moves the SAME `selected`
  // index the node-click popover already uses — dragging the handle, clicking
  // the track, or pressing ‹/› all open the identical popover a direct node
  // click would, no separate UI state to keep in sync.
  const nodeTimesMs = nodes.map((_, i) => {
    if (i === 0) return new Date(events[0].eventTimestamp).getTime();
    if (i === nodes.length - 1) return new Date(events[events.length - 1].eventTimestamp).getTime();
    return new Date(events[i - 1].eventTimestamp).getTime();
  });
  const scrubStartMs = nodeTimesMs[0];
  const scrubEndMs = nodeTimesMs[nodeTimesMs.length - 1];
  const scrubIndex = selected ?? nodes.length - 1;
  const scrubFraction = scrubEndMs === scrubStartMs ? 1 : (nodeTimesMs[scrubIndex] - scrubStartMs) / (scrubEndMs - scrubStartMs);
  function seekScrubberToClientX(clientX: number) {
    const el = scrubTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const fraction = rect.width === 0 ? 0 : Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const target = scrubStartMs + fraction * (scrubEndMs - scrubStartMs);
    let best = 0, bestDiff = Infinity;
    nodeTimesMs.forEach((t, i) => {
      const diff = Math.abs(t - target);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    });
    setSelected(best);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "8px 12px", background: "#fafafa", border: "1px solid #ededf0", borderRadius: 10 }}>
        <span style={{ fontSize: 10.5, color: "#71717a", whiteSpace: "nowrap" }}>{formatClockTime(scrubStartMs)}</span>
        <div
          ref={scrubTrackRef}
          onPointerDown={(e) => {
            setScrubDragging(true);
            (e.currentTarget as Element).setPointerCapture(e.pointerId);
            seekScrubberToClientX(e.clientX);
          }}
          onPointerMove={(e) => { if (scrubDragging) seekScrubberToClientX(e.clientX); }}
          onPointerUp={() => setScrubDragging(false)}
          onPointerLeave={() => setScrubDragging(false)}
          title="Drag or click to step through this trace"
          style={{ position: "relative", flex: 1, height: 6, background: "#e4e4e7", borderRadius: 3, cursor: "pointer" }}
        >
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${scrubFraction * 100}%`, background: "#2563eb", borderRadius: 3 }} />
          <div style={{
            position: "absolute", top: "50%", left: `${scrubFraction * 100}%`, width: 12, height: 12, borderRadius: "50%",
            background: "#2563eb", border: "2px solid #ffffff", boxShadow: "0 1px 3px rgba(0,0,0,0.3)", transform: "translate(-50%,-50%)",
          }} />
        </div>
        <button type="button" onClick={() => setSelected(Math.max(0, scrubIndex - 1))} disabled={scrubIndex <= 0}
          title="Previous step"
          style={{ border: "1px solid #e4e4e7", background: "#ffffff", borderRadius: 6, width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", cursor: scrubIndex <= 0 ? "default" : "pointer", opacity: scrubIndex <= 0 ? 0.4 : 1, color: "#52525b", fontSize: 13, padding: 0 }}
        >‹</button>
        <span style={{ fontSize: 10.5, color: "#3f3f46", fontWeight: 600, whiteSpace: "nowrap", minWidth: 68, textAlign: "center" }}>
          {formatClockTime(nodeTimesMs[scrubIndex])}
        </span>
        <button type="button" onClick={() => setSelected(Math.min(nodes.length - 1, scrubIndex + 1))} disabled={scrubIndex >= nodes.length - 1}
          title="Next step"
          style={{ border: "1px solid #e4e4e7", background: "#ffffff", borderRadius: 6, width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", cursor: scrubIndex >= nodes.length - 1 ? "default" : "pointer", opacity: scrubIndex >= nodes.length - 1 ? 0.4 : 1, color: "#52525b", fontSize: 13, padding: 0 }}
        >›</button>
      </div>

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
          onClick={(e) => { if (!(e.target as HTMLElement).closest("[data-graph-node]")) setSelected(null); }}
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
              const ring = selected === i ? "0 0 0 2px #2563eb" : "none";
              if (n.type === "identity") {
                return (
                  <div
                    key={i} data-graph-node onClick={() => setSelected(s => (s === i ? null : i))} title="Click for details"
                    style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", width: 130, cursor: "pointer" }}
                  >
                    <div style={{ position: "relative", width: 42, height: 42, borderRadius: "50%", border: "2px solid #2563eb33", background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: ring }}>
                      <PersonIcon />
                      {browserInfo?.os && (
                        <div style={{
                          position: "absolute", top: -3, left: -3, width: 18, height: 18, borderRadius: "50%",
                          background: "#ffffff", border: "1px solid #ededf0", display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <OsIcon os={browserInfo.os} />
                        </div>
                      )}
                    </div>
                    {email && <div style={{ fontSize: 9.5, color: "#52525b", marginTop: 5, textAlign: "center", wordBreak: "break-all", lineHeight: 1.3 }}>{email}</div>}
                  </div>
                );
              }
              if (n.type === "block") {
                return (
                  <div
                    key={i} data-graph-node onClick={() => setSelected(s => (s === i ? null : i))} title="Click for details"
                    style={{
                      position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)",
                      display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8,
                      background: "#fef2f2", border: "1px solid #dc2626", whiteSpace: "nowrap", cursor: "pointer", boxShadow: ring,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#dc2626" strokeWidth="1.8"/><path d="M5.5 5.5l13 13" stroke="#dc2626" strokeWidth="1.8"/></svg>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#dc2626" }}>Block</span>
                  </div>
                );
              }
              return (
                <div
                  key={i} data-graph-node onClick={() => setSelected(s => (s === i ? null : i))} title="Click for details"
                  style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)", cursor: "pointer", borderRadius: 8, boxShadow: ring }}
                >
                  <EntityNode kind={n.kind!} text={n.text!} hidden={attackUrlsHidden} repeatCount={n.repeatCount} />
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

        {selected !== null && selPos && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              left: popupLeft,
              width: POPUP_W,
              maxHeight: popupMaxH,
              overflowY: "auto",
              zIndex: 30,
              background: "#ffffff",
              border: "1px solid #e4e4e7",
              borderRadius: 10,
              boxShadow: "0 10px 28px rgba(24,24,27,0.14), 0 2px 8px rgba(24,24,27,0.06)",
              padding: "12px 14px",
              ...(popupOpensUpward ? { bottom: CANVAS_H - popupAnchorY + POPUP_GAP } : { top: popupAnchorY + POPUP_GAP }),
            }}
          >
            <div style={{
              position: "absolute", left: popupArrowLeft, width: 12, height: 12, background: "#ffffff",
              transform: "rotate(45deg)",
              ...(popupOpensUpward
                ? { bottom: -6, borderBottom: "1px solid #e4e4e7", borderRight: "1px solid #e4e4e7" }
                : { top: -6, borderTop: "1px solid #e4e4e7", borderLeft: "1px solid #e4e4e7" }),
            }} />
            {(() => {
              if (selected === 0) {
                return (
                  <NodeDetailPanel
                    title="Identity"
                    time={events[0] ? `Chain started ${formatEventTime(events[0].eventTimestamp)}` : undefined}
                    rows={[
                      { label: "User", value: email || "Not available" },
                      { label: "Steps in chain", value: String(events.length) },
                    ]}
                    onClose={() => setSelected(null)}
                  />
                );
              }
              if (selected === nodes.length - 1) {
                return (
                  <NodeDetailPanel
                    title="Block"
                    time={lastTime ? `Blocked at ${lastTime}` : undefined}
                    rows={[
                      { label: "Policy", value: blockEdgeLabel },
                      { label: "Trigger", value: lastKind ? String(lastKind) : "—" },
                    ]}
                    onClose={() => setSelected(null)}
                  />
                );
              }
              const ev = events[selected - 1];
              if (!ev) return null;
              const uniformRepeat = !!ev.repeatCount && ev.repeatCount > 1 && ev.repeatKinds?.length === 1;
              const mixedRepeat = !!ev.repeatCount && ev.repeatCount > 1 && (ev.repeatKinds?.length ?? 0) > 1;
              const baseKind = mixedRepeat ? "Activity" : `${ev.kind.charAt(0).toUpperCase()}${ev.kind.slice(1)}`;
              const kindLabel = `${baseKind}${uniformRepeat || mixedRepeat ? ` ×${ev.repeatCount}` : ""}`;
              return (
                <NodeDetailPanel
                  title={`${kindLabel} — step ${selected} of ${events.length}`}
                  time={formatEventTime(ev.eventTimestamp)}
                  rows={eventDetailRows(ev, attackUrlsHidden)}
                  onClose={() => setSelected(null)}
                />
              );
            })()}
          </div>
        )}
      </div>

      {(firstTime || lastTime) && (
        <div style={{ fontSize: 10.5, color: "#a1a1aa", marginTop: 10 }}>
          {firstTime && <>Started {firstTime}</>}
          {firstTime && lastTime && firstTime !== lastTime && <> · Blocked {lastTime}</>}
        </div>
      )}
      {attackUrlsHidden && (
        <div style={{ marginTop: 6, fontSize: 10.5, color: "#a1a1aa" }}>
          URLs on this trace are hidden by your organization&apos;s privacy setting.
        </div>
      )}
    </div>
  );
}
