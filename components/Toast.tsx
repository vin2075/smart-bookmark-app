"use client";

interface Props {
  message: string;
  type: "success" | "error";
}

export default function Toast({ message, type }: Props) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 toast-enter">
      <div
        className="flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border"
        style={{
          background: type === "success" ? "#f0fdf4" : "#fef2f2",
          color: type === "success" ? "#15803d" : "#dc2626",
          borderColor: type === "success" ? "#bbf7d0" : "#fecaca",
          boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
        }}
      >
        {type === "success" ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        )}
        <span>{message}</span>
      </div>
    </div>
  );
}
