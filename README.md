# 🔖 Smart Bookmark Keeper

A private, real-time bookmark manager built with **Next.js 15**,
**Supabase**, and **Tailwind CSS**.

------------------------------------------------------------------------

## 🚀 Overview

Smart Bookmark Keeper is a secure, production-ready bookmark management
system that demonstrates:

-   Google OAuth authentication
-   Database-level security using Row Level Security (RLS)
-   Real-time updates using Supabase Realtime
-   Full CRUD operations
-   SSR + client-side integration using Next.js 15
-   Deployment on Vercel

This project focuses not just on functionality, but on secure
architecture and real-world production considerations.

------------------------------------------------------------------------

## 🔐 Authentication & Security

Authentication is handled using **Supabase Auth (Google OAuth)**.

Flow: 1. User clicks "Continue with Google" 2. Supabase redirects to
Google OAuth 3. Google verifies identity 4. Supabase exchanges the code
for a session 5. Middleware validates session on every request

### Row Level Security (RLS)

The `bookmarks` table enforces strict isolation:

``` sql
USING (auth.uid() = user_id)
```

This ensures: - Users can only access their own bookmarks - Even direct
API access cannot bypass isolation - Security is enforced at the
database layer

------------------------------------------------------------------------

## ⚡ Real-Time Architecture

Supabase Realtime listens to PostgreSQL WAL (Write-Ahead Log) and
broadcasts changes via WebSocket.

Client subscribes using:

``` ts
supabase.channel('bookmarks-channel')
  .on('postgres_changes', {
    event: 'INSERT',
    filter: `user_id=eq.${user.id}`
  }, (payload) => {
    setBookmarks(prev => [payload.new, ...prev]);
  })
  .subscribe()
```

This enables: - Instant updates across tabs - No page refresh required -
Multi-session sync

------------------------------------------------------------------------

## 🧠 Key Implementation Decisions

-   Server-side fetching for initial dashboard load
-   Client-side state for real-time updates
-   Middleware-based session refresh using `@supabase/ssr`
-   Separation of server and browser Supabase clients
-   Duplicate prevention logic in realtime handler

------------------------------------------------------------------------

# 🐛 Problems Faced & Solutions

## 1️⃣ RLS Blocking All Queries

**Problem:** Queries returned empty arrays.

**Cause:** RLS enabled without policies.\
Postgres blocks all access when RLS is enabled but no policy exists.

**Solution:** Created SELECT, INSERT, UPDATE, DELETE policies enforcing:

``` sql
auth.uid() = user_id
```

------------------------------------------------------------------------

## 2️⃣ Duplicate Bookmarks Appearing

**Problem:** Bookmarks appeared twice after creation.

**Cause:** State was updated from both: - API response - Realtime INSERT
event

**Solution:** Added ID-based duplication guard:

``` ts
setBookmarks(prev => {
  if (prev.find(b => b.id === newBookmark.id)) return prev;
  return [newBookmark, ...prev];
});
```

------------------------------------------------------------------------

## 3️⃣ Realtime Not Working Initially

**Problem:** Bookmarks only appeared after refresh.

**Cause:** - Missing user_id filter - Incomplete UPDATE/DELETE payloads

**Fixes:** - Added filter: `user_id=eq.${user.id}` - Executed:

``` sql
ALTER TABLE public.bookmarks REPLICA IDENTITY FULL;
```

------------------------------------------------------------------------

## 4️⃣ OAuth Redirect URI Mismatch

**Error:** redirect_uri_mismatch

**Cause:** Google OAuth redirect URI did not exactly match Supabase
callback.

**Solution:** Copied exact Supabase callback URL into Google Cloud
Console and Supabase Auth settings.

------------------------------------------------------------------------

## 5️⃣ Session Not Persisting in Production

**Problem:** Users logged out after refresh on Vercel.

**Cause:** Middleware was not properly refreshing session cookies.

**Solution:** - Ensured middleware calls `supabase.auth.getUser()` -
Correct cookie forwarding logic implemented - Verified environment
variables in Vercel

------------------------------------------------------------------------

## 6️⃣ Next.js 15 Dynamic Params Change

**Problem:** TypeScript error in dynamic route handlers.

**Cause:** `params` is now a Promise in Next.js 15.

**Fix:**

``` ts
{ params }: { params: Promise<{ id: string }> }
const { id } = await params;
```

------------------------------------------------------------------------

# 🎯 What This Project Demonstrates

-   Secure backend architecture
-   Database-level authorization
-   Real-time WebSocket integrations
-   OAuth integration
-   Production deployment workflow
-   Handling framework-level breaking changes
-   Solving real-world debugging issues

------------------------------------------------------------------------

## 🌍 Deployment

Deployed on **Vercel** with:

-   Production environment variables
-   Supabase Auth URL configuration
-   Secure public API keys only
-   Middleware-based route protection

------------------------------------------------------------------------

This project showcases how authentication, authorization, real-time
systems, and frontend state management integrate into a secure
production-ready application.
