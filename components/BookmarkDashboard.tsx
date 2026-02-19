"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import BookmarkCard from "./BookmarkCard";
import AddBookmarkForm from "./AddBookmarkForm";
import Toast from "./Toast";

export interface Bookmark {
  id: string;
  user_id: string;
  title: string;
  url: string;
  created_at: string;
}

interface Props {
  user: User;
  initialBookmarks: Bookmark[];
}

export default function BookmarkDashboard({ user, initialBookmarks }: Props) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
  const [isConnected, setIsConnected] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const supabase = createClient();
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  // Realtime subscription with enhanced logging
  useEffect(() => {
    console.log("🔌 Setting up Realtime subscription for user:", user.id);
    
    const channel = supabase
      .channel("bookmarks-channel", {
        config: {
          broadcast: { self: true },
        },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("📥 Realtime INSERT:", payload);
          const newBookmark = payload.new as Bookmark;
          setBookmarks((prev) => {
            // Avoid duplicates
            if (prev.find((b) => b.id === newBookmark.id)) {
              console.log("⚠️ Duplicate bookmark prevented:", newBookmark.id);
              return prev;
            }
            console.log("✅ Adding new bookmark to state:", newBookmark.title);
            return [newBookmark, ...prev];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("📝 Realtime UPDATE:", payload);
          const updated = payload.new as Bookmark;
          setBookmarks((prev) =>
            prev.map((b) => (b.id === updated.id ? updated : b))
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "bookmarks",
        },
        (payload) => {
          console.log("🗑️ Realtime DELETE:", payload);
          const deleted = payload.old as Bookmark;
          setBookmarks((prev) => prev.filter((b) => b.id !== deleted.id));
        }
      )
      .subscribe((status, err) => {
        console.log("📡 Realtime status:", status);
        if (err) {
          console.error("❌ Realtime error:", err);
        }
        setIsConnected(status === "SUBSCRIBED");
        
        if (status === "SUBSCRIBED") {
          console.log("✅ Successfully subscribed to realtime updates!");
        } else if (status === "CHANNEL_ERROR") {
          console.error("❌ Channel error - realtime not working");
        } else if (status === "TIMED_OUT") {
          console.error("⏱️ Subscription timed out");
        } else if (status === "CLOSED") {
          console.log("🔒 Channel closed");
        }
      });

    return () => {
      console.log("🔌 Cleaning up Realtime subscription");
      supabase.removeChannel(channel);
    };
  }, [supabase, user.id]);

  const handleAddBookmark = async (title: string, url: string) => {
    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, url }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || "Failed to add bookmark";
        showToast(errorMessage, "error");
        return false;
      }

      // OPTIMISTIC UPDATE: Add bookmark to UI immediately
      // Don't wait for realtime - that's just for cross-tab sync
      const newBookmark = data as Bookmark;
      setBookmarks((prev) => {
        // Avoid duplicates (in case realtime already added it)
        if (prev.find((b) => b.id === newBookmark.id)) {
          return prev;
        }
        return [newBookmark, ...prev];
      });

      showToast("Bookmark added!");
      return true;
    } catch (error) {
      console.error("Network error:", error);
      showToast("Network error. Please check your connection.", "error");
      return false;
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    // Optimistic update
    setBookmarks((prev) => prev.filter((b) => b.id !== id));

    const response = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showToast("Failed to delete bookmark", "error");
      // Rollback - refetch
      const res = await fetch("/api/bookmarks");
      const data = await res.json();
      setBookmarks(data);
    } else {
      showToast("Bookmark deleted");
    }
  };

  const handleUpdateTitle = async (id: string, newTitle: string) => {
    // OPTIMISTIC UPDATE: Update UI immediately
    const oldBookmarks = bookmarks;
    setBookmarks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, title: newTitle } : b))
    );

    const response = await fetch(`/api/bookmarks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle }),
    });

    if (!response.ok) {
      // Rollback on error
      setBookmarks(oldBookmarks);
      const data = await response.json();
      showToast(data.error || "Failed to update title", "error");
      return false;
    }

    showToast("Title updated!");
    return true;
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  const filteredBookmarks = bookmarks.filter(
    (b) =>
      searchQuery === "" ||
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.url.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const avatarUrl = user.user_metadata?.avatar_url;
  const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "User";

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-sm"
        style={{ background: "rgba(255,255,255,0.85)", borderColor: "var(--border)" }}
      >
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #16a34a, #15803d)" }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <span
              className="font-semibold text-base hidden sm:block"
              style={{ color: "var(--text-primary)", fontFamily: "'DM Serif Display', serif" }}
            >
              Smart Bookmark Keeper
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Realtime indicator */}
            <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full" style={{ background: "var(--bg-primary)" }}>
              <div
                className={`w-2 h-2 rounded-full ${isConnected ? "pulse-dot" : ""}`}
                style={{ background: isConnected ? "#16a34a" : "#94a3b8" }}
              />
              <span style={{ color: isConnected ? "#16a34a" : "var(--text-secondary)" }}>
                {isConnected ? "Live" : "Connecting…"}
              </span>
            </div>

            {/* User menu */}
            <div className="flex items-center gap-2">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover border-2"
                  style={{ borderColor: "var(--border)" }}
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold text-white"
                  style={{ background: "#16a34a" }}
                >
                  {displayName[0]?.toUpperCase()}
                </div>
              )}
              <button
                onClick={handleLogout}
                className="text-sm px-3 py-1.5 rounded-lg font-medium transition-colors hover:opacity-80"
                style={{ color: "var(--text-secondary)", background: "var(--bg-primary)" }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Add Bookmark Form */}
        <AddBookmarkForm onAdd={handleAddBookmark} />

        {/* Bookmarks Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2
              className="text-lg font-semibold"
              style={{ color: "var(--text-primary)", fontFamily: "'DM Serif Display', serif" }}
            >
              My Bookmarks
              {bookmarks.length > 0 && (
                <span
                  className="ml-2 text-sm font-normal px-2 py-0.5 rounded-full"
                  style={{ background: "var(--accent-light)", color: "var(--accent)" }}
                >
                  {bookmarks.length}
                </span>
              )}
            </h2>

            {/* Search */}
            {bookmarks.length > 2 && (
              <div className="relative">
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5"
                  style={{ color: "var(--text-secondary)" }}
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search…"
                  className="pl-8 pr-3 py-1.5 text-sm rounded-lg border outline-none focus:ring-2 transition-all w-36"
                  style={{
                    borderColor: "var(--border)",
                    background: "var(--bg-card)",
                    color: "var(--text-primary)",
                    "--tw-ring-color": "rgba(22, 163, 74, 0.2)",
                  } as React.CSSProperties}
                />
              </div>
            )}
          </div>

          {/* Empty state */}
          {bookmarks.length === 0 ? (
            <div
              className="rounded-2xl border-2 border-dashed p-12 text-center"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="text-4xl mb-3">🔖</div>
              <h3 className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                No bookmarks yet
              </h3>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Add your first bookmark using the form above
              </p>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div
              className="rounded-2xl border-2 border-dashed p-10 text-center"
              style={{ borderColor: "var(--border)" }}
            >
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                No bookmarks match &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookmarks.map((bookmark, index) => (
                <div
                  key={bookmark.id}
                  className="animate-slide-in"
                  style={{ animationDelay: `${index * 0.05}s`, animationFillMode: "both" }}
                >
                  <BookmarkCard
                    bookmark={bookmark}
                    onDelete={handleDeleteBookmark}
                    onUpdateTitle={handleUpdateTitle}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Toast notification */}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}