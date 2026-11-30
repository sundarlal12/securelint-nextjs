"use client";
import React, { useEffect, useState } from "react";
import { fetchIncidentRelated } from "@/lib/adminApi";

interface Props {
  incidentId: string | number;
}

interface RelatedRow {
  id: string | number;
  severity?: string;
  type?: string;
  secret_type?: string;
  tab_url?: string;
  timestamp?: string;
  extra?: { attackUrlsHidden?: boolean; domain?: string };
  _related_reason?: "same_attack_chain" | "shared_file_hash";
}

const sevColor: Record<string, string> = {
  critical: "#b91c1c", high: "#c2410c", medium: "#b45309", low: "#3f6212",
};

function Skeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ height: 52, borderRadius: 10, background: "#f4f4f5" }} />
      ))}
    </div>
  );
}

// Minimal, defensive shape check — never render something that doesn't look
// like a well-formed incident row from our own API.
function isSaneRow(r: unknown): r is RelatedRow {
  return !!r && typeof r === "object" && "id" in (r as object);
}

export default function RelatedAttacksView({ incidentId }: Props) {
  // Parent remounts this component with key={incidentId} whenever the
  // drawer opens a different incident, so initial state is naturally
  // "loading" per-incident without needing to reset it inside the effect.
  const [rows, setRows] = useState<RelatedRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchIncidentRelated(incidentId).then(res => {
      if (cancelled) return;
      const related = res?.related;
      if (Array.isArray(related) && related.every(isSaneRow)) {
        setRows(related as RelatedRow[]);
      } else if (related === undefined) {
        setFailed(true);
      } else {
        // Malformed response — fail closed rather than risk rendering unexpected data.
        setRows([]);
      }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [incidentId]);

  if (failed) {
    return <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>Could not load related attacks right now.</div>;
  }
  if (rows === null) return <Skeleton />;
  if (rows.length === 0) {
    return <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>No related attacks found in your organization.</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 11, color: "#a1a1aa", marginBottom: 2 }}>
        Other incidents in your organization linked to this one.
      </div>
      {rows.map(r => {
        const sev = (r.severity ?? "").toLowerCase();
        const hidden = r.extra?.attackUrlsHidden;
        const label = hidden ? r.extra?.domain ?? "(hidden)" : (r.tab_url ?? r.extra?.domain ?? "—");
        const reasonLabel = r._related_reason === "same_attack_chain" ? "Same attack chain" : r._related_reason === "shared_file_hash" ? "Shared file hash" : null;
        let when = "";
        try { when = r.timestamp ? new Date(r.timestamp).toLocaleString() : ""; } catch { /* ignore */ }
        return (
          <div key={String(r.id)} style={{ padding: "10px 12px", borderRadius: 10, background: "#fafafa", border: "1px solid #fafafa", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{
              width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
              background: sevColor[sev] ?? "#a1a1aa",
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11.5, color: "#18181b", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {r.type ?? r.secret_type ?? "incident"} — <span style={{ fontWeight: 400, color: "#52525b" }}>{label}</span>
              </div>
              {when && <div style={{ fontSize: 9.5, color: "#a1a1aa", marginTop: 2 }}>{when}</div>}
            </div>
            {reasonLabel && (
              <span style={{ fontSize: 9, padding: "2px 8px", borderRadius: 20, background: "#f1f4fa", border: "1px solid #cbd5f4", color: "#2563eb", flexShrink: 0 }}>
                {reasonLabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
