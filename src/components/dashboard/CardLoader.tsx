// "use client";
// import { useState, useEffect, ReactNode } from "react";

// export function CardLoader() {
//   return (
//     <div style={{
//       display: "flex", alignItems: "center", justifyContent: "center",
//       minHeight: 120, width: "100%",
//     }}>
//       <style>{`
//         @keyframes cardSpin {
//           0% { transform: rotate(0deg); }
//           100% { transform: rotate(360deg); }
//         }
//       `}</style>
//       <div style={{ position: "relative", width: 36, height: 36 }}>
//         <div style={{
//           width: 36, height: 36, borderRadius: "50%",
//           border: "3px solid #21262d",
//           borderTopColor: "#2dd4bf",
//           animation: "cardSpin 0.8s linear infinite",
//         }} />
//         <div style={{
//           position: "absolute", inset: 10, borderRadius: "50%",
//           background: "#2dd4bf", opacity: 0.3,
//         }} />
//       </div>
//     </div>
//   );
// }

// export function LazyCard({ children, delay = 400 }: { children: ReactNode; delay?: number }) {
//   const [ready, setReady] = useState(false);
//   useEffect(() => {
//     const t = setTimeout(() => setReady(true), delay);
//     return () => clearTimeout(t);
//   }, [delay]);
//   if (!ready) return <CardLoader />;
//   return <>{children}</>;
// }


"use client";
import { useState, useEffect, ReactNode } from "react";

const styles = `
  @keyframes cardLoaderSpin {
    to { transform: rotate(360deg); }
  }
  @keyframes cardFadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`;

export function CardLoader() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 120,
        width: "100%",
      }}
    >
      <style>{styles}</style>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          border: "2px solid #eeeef0",      // track
          borderTopColor: "#0a0a0a",          // near-black, matching dashboard ink
          animation: "cardLoaderSpin 0.75s cubic-bezier(0.4,0,0.2,1) infinite",
        }}
      />
    </div>
  );
}

/** Open-box line icon for "nothing here yet" states — used instead of bare text. */
export function EmptyBoxIcon({ size = 36, color = "#d4d4d8" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M6 18L24 10L42 18V37a2 2 0 01-2 2H8a2 2 0 01-2-2V18Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 18L24 26L42 18" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 26V39" stroke={color} strokeWidth="2" />
      <path d="M16 14L24 18L32 14" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Standard "no data" placeholder: icon + message, centered. */
export function EmptyState({ message, minHeight = 160 }: { message: string; minHeight?: number }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: 10, minHeight, width: "100%", padding: "24px 16px",
    }}>
      <EmptyBoxIcon />
      <span style={{ fontSize: 12, color: "#a1a1aa", textAlign: "center" }}>{message}</span>
    </div>
  );
}

export function LazyCard({
  children,
  delay = 400,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  if (!ready) return <CardLoader />;

  return (
    // Inherits the card's flex column so children can still use `flex: 1` and
    // `marginTop: auto` — a plain block wrapper would swallow both.
    <div
      style={{
        animation: "cardFadeUp 0.35s ease both",
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
      }}
    >
      {children}
    </div>
  );
}