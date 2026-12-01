"use client";
import React, { useEffect, useState } from "react";
import { fetchIncidentScreenshot } from "@/lib/adminApi";
import { CardLoader } from "@/components/dashboard/CardLoader";

interface Props {
  incidentId: string | number;
  screenshotAttachmentId: string | null;
}

function EmptyState() {
  return (
    <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>
      No screenshot was captured for this detection.
    </div>
  );
}

export default function AttackVisionView({ incidentId, screenshotAttachmentId }: Props) {
  // Parent remounts this component with key={incidentId} whenever the
  // drawer opens a different incident, so initial state reads directly
  // from the prop instead of needing a synchronous reset inside the effect.
  const [url, setUrl] = useState<string | null | undefined>(screenshotAttachmentId ? undefined : null); // undefined = loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!screenshotAttachmentId) return;
    let cancelled = false;
    // Always fetched fresh — a signed URL expires after 5 minutes and is
    // never cached/stored client-side.
    fetchIncidentScreenshot(incidentId).then(res => {
      if (cancelled) return;
      if (res && typeof res.url === "string") setUrl(res.url);
      else if (res && res.url === null) setUrl(null);
      else setFailed(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [incidentId, screenshotAttachmentId]);

  if (!screenshotAttachmentId || url === null) return <EmptyState />;
  if (failed) {
    return <div style={{ padding: "40px 16px", textAlign: "center", color: "#a1a1aa", fontSize: 12 }}>Could not load the screenshot right now.</div>;
  }
  if (url === undefined) {
    return (
      <div style={{ height: 260, borderRadius: 12, background: "#fafafa", border: "1px solid #fafafa", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <CardLoader />
      </div>
    );
  }

  return (
    <div>
      <div style={{ background: "#fafafa", border: "1px solid #fafafa", borderRadius: 12, padding: 10 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Page as blocked" style={{ width: "100%", borderRadius: 8, display: "block" }} />
      </div>
      <div style={{ fontSize: 10.5, color: "#a1a1aa", marginTop: 8, textAlign: "center" }}>
        Captured at the moment this page was blocked.
      </div>
    </div>
  );
}
