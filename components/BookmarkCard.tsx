"use client";

import { useState } from "react";
import type { Bookmark } from "./BookmarkDashboard";

interface Props {
  bookmark: Bookmark;
  onDelete: (id: string) => void;
  onUpdateTitle: (id: string, title: string) => Promise<boolean>;
}

function getFaviconUrl(url: string) {
  try {
    const domain = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  } catch {
    return null;
  }
}

function getTimeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return "Added just now";
  if (diffMin < 60) return `Added ${diffMin} minute${diffMin !== 1 ? "s" : ""} ago`;
  if (diffHr < 24) return `Added ${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
  if (diffDay < 7) return `Added ${diffDay} day${diffDay !== 1 ? "s" : ""} ago`;
  return `Added ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export default function BookmarkCard({ bookmark, onDelete, onUpdateTitle }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(bookmark.title);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [faviconError, setFaviconError] = useState(false);
  const faviconUrl = getFaviconUrl(bookmark.url);

  const handleSaveTitle = async () => {
    if (!editTitle.trim() || editTitle.trim() === bookmark.title) {
      setIsEditing(false);
      setEditTitle(bookmark.title);
      return;
    }
    setIsSaving(true);
    const success = await onUpdateTitle(bookmark.id, editTitle.trim());
    setIsSaving(false);
    if (success) setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSaveTitle();
    if (e.key === "Escape") {
      setIsEditing(false);
      setEditTitle(bookmark.title);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(bookmark.id);
  };

  // Get display domain
  let displayDomain = bookmark.url;
  try {
    displayDomain = new URL(bookmark.url).hostname.replace("www.", "");
  } catch {
    // keep original
  }

  return (
    <div
      className={`bookmark-card rounded-xl border p-4 flex items-start gap-3.5 group transition-all ${isDeleting ? "opacity-40" : ""}`}
      style={{ background: "var(--bg-card)", borderColor: "var(--border)", boxShadow: "var(--shadow)" }}
    >
      {/* Favicon */}
      <div
        className="flex-shrink-0 w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center mt-0.5"
        style={{ background: "#f1f5f9", border: "1px solid var(--border)" }}
      >
        {faviconUrl && !faviconError ? (
          <img
            src={faviconUrl}
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 object-contain"
            onError={() => setFaviconError(true)}
          />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-2 mb-1">
            <input
              autoFocus
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveTitle}
              className="flex-1 text-sm font-semibold px-2 py-1 rounded-lg border outline-none focus:ring-2 transition-all"
              style={{
                borderColor: "var(--accent)",
                background: "var(--bg-primary)",
                color: "var(--text-primary)",
                "--tw-ring-color": "rgba(22, 163, 74, 0.2)",
              } as React.CSSProperties}
            />
            <button
              onClick={handleSaveTitle}
              disabled={isSaving}
              className="p-1 rounded-lg text-white text-xs font-medium transition-colors"
              style={{ background: "#16a34a" }}
            >
              {isSaving ? (
                <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </button>
            <button
              onClick={() => { setIsEditing(false); setEditTitle(bookmark.title); }}
              className="p-1 rounded-lg transition-colors"
              style={{ background: "#fee2e2", color: "#ef4444" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <div className="flex items-start gap-1.5 mb-0.5">
            <h3
              className="text-sm font-semibold leading-snug truncate cursor-pointer hover:underline flex-1"
              style={{ color: "var(--text-primary)" }}
              onClick={() => window.open(bookmark.url, "_blank", "noopener,noreferrer")}
              title={bookmark.title}
            >
              {bookmark.title}
            </h3>
            {/* Edit title button - shown on hover */}
            <button
              onClick={() => setIsEditing(true)}
              className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-0.5 rounded transition-opacity"
              style={{ color: "var(--text-secondary)" }}
              title="Edit title"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          </div>
        )}

        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs hover:underline truncate block"
          style={{ color: "var(--accent)" }}
          title={bookmark.url}
        >
          {displayDomain}
        </a>
        <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
          {getTimeAgo(bookmark.created_at)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex-shrink-0 flex items-center gap-1.5">
        {/* Open link button */}
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="opacity-0 group-hover:opacity-100 p-2 rounded-lg transition-all duration-150 hover:shadow-sm"
          style={{ background: "#f0fdf4", color: "#16a34a" }}
          title="Open link"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>

        {/* Delete button */}
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="p-2 rounded-lg font-medium text-sm transition-all duration-150 flex items-center gap-1.5 hover:shadow-sm disabled:opacity-50"
          style={{ background: "#fee2e2", color: "#dc2626" }}
          title="Delete bookmark"
        >
          {isDeleting ? (
            <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          )}
          <span className="hidden sm:block text-xs font-semibold">Delete</span>
        </button>
      </div>
    </div>
  );
}
