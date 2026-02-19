"use client";

import { useState, useRef } from "react";

interface Props {
  onAdd: (title: string, url: string) => Promise<boolean>;
}

export default function AddBookmarkForm({ onAdd }: Props) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; url?: string }>({});
  const titleRef = useRef<HTMLInputElement>(null);

  const validate = () => {
    const newErrors: { title?: string; url?: string } = {};
    if (!title.trim()) newErrors.title = "Title is required";
    if (!url.trim()) {
      newErrors.url = "URL is required";
    } else {
      try {
        const u = new URL(url.trim().startsWith("http") ? url.trim() : `https://${url.trim()}`);
        if (!["http:", "https:"].includes(u.protocol)) {
          newErrors.url = "Please enter a valid URL";
        }
      } catch {
        newErrors.url = "Please enter a valid URL";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setErrors({}); // Clear previous errors
    
    try {
      // Auto-prefix https if missing
      const normalizedUrl = url.trim().startsWith("http") ? url.trim() : `https://${url.trim()}`;
      const success = await onAdd(title.trim(), normalizedUrl);
      
      if (success) {
        setTitle("");
        setUrl("");
        setErrors({});
        titleRef.current?.focus();
      }
    } catch (error) {
      console.error("Form submission error:", error);
      setErrors({ url: "Failed to add bookmark. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="rounded-2xl p-6 shadow-sm border"
      style={{ background: "var(--bg-card)", borderColor: "var(--border)", boxShadow: "var(--shadow)" }}
    >
      <h2
        className="text-lg font-semibold mb-5"
        style={{ color: "var(--text-primary)", fontFamily: "'DM Serif Display', serif" }}
      >
        Add New Bookmark
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="bookmark-title"
            className="block text-sm font-medium mb-1.5"
            style={{ color: "var(--text-primary)" }}
          >
            Title
          </label>
          <input
            ref={titleRef}
            id="bookmark-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="Enter bookmark title"
            className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2"
            style={{
              borderColor: errors.title ? "#ef4444" : "var(--border)",
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              "--tw-ring-color": errors.title ? "rgba(239, 68, 68, 0.2)" : "rgba(22, 163, 74, 0.2)",
            } as React.CSSProperties}
          />
          {errors.title && (
            <p className="mt-1 text-xs text-red-500">{errors.title}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="bookmark-url"
            className="block text-sm font-medium mb-1.5"
            style={{ color: "var(--text-primary)" }}
          >
            URL
          </label>
          <input
            id="bookmark-url"
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (errors.url) setErrors((prev) => ({ ...prev, url: undefined }));
            }}
            placeholder="Enter bookmark URL (e.g., https://example.com)"
            className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2"
            style={{
              borderColor: errors.url ? "#ef4444" : "var(--border)",
              background: "var(--bg-primary)",
              color: "var(--text-primary)",
              "--tw-ring-color": errors.url ? "rgba(239, 68, 68, 0.2)" : "rgba(22, 163, 74, 0.2)",
            } as React.CSSProperties}
          />
          {errors.url && (
            <p className="mt-1 text-xs text-red-500">{errors.url}</p>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 flex items-center gap-2 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ background: isLoading ? "#86efac" : "linear-gradient(135deg, #16a34a, #15803d)" }}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Adding…</span>
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>Add Bookmark</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}