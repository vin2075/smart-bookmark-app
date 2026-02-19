import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET - Fetch all bookmarks for the authenticated user
export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST - Create a new bookmark
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { title, url } = body;

  if (!title || !url) {
    return NextResponse.json({ error: "Title and URL are required" }, { status: 400 });
  }

  // Validate URL
  try {
    new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
  }

  const trimmedTitle = title.trim();
  const trimmedUrl = url.trim();

  // Check for duplicate title
  const { data: existingTitle } = await supabase
    .from("bookmarks")
    .select("id, title")
    .eq("user_id", user.id)
    .eq("title", trimmedTitle)
    .maybeSingle();

  if (existingTitle) {
    return NextResponse.json({ 
      error: `A bookmark with the title "${trimmedTitle}" already exists` 
    }, { status: 409 });
  }

  // Check for duplicate URL
  const { data: existingUrl } = await supabase
    .from("bookmarks")
    .select("id, url, title")
    .eq("user_id", user.id)
    .eq("url", trimmedUrl)
    .maybeSingle();

  if (existingUrl) {
    return NextResponse.json({ 
      error: `This URL is already bookmarked as "${existingUrl.title}"` 
    }, { status: 409 });
  }

  // Insert with error handling for unique constraint violations
  const { data, error } = await supabase
    .from("bookmarks")
    .insert({
      user_id: user.id,
      title: trimmedTitle,
      url: trimmedUrl,
    })
    .select()
    .single();

  if (error) {
    // Check if it's a unique constraint violation (just in case checks above missed it)
    if (error.code === '23505') {
      // Parse which constraint failed
      if (error.message.includes('idx_bookmarks_user_title')) {
        return NextResponse.json({ 
          error: `A bookmark with the title "${trimmedTitle}" already exists` 
        }, { status: 409 });
      }
      if (error.message.includes('idx_bookmarks_user_url')) {
        return NextResponse.json({ 
          error: `This URL is already bookmarked` 
        }, { status: 409 });
      }
      // Generic duplicate error
      return NextResponse.json({ 
        error: "This bookmark already exists" 
      }, { status: 409 });
    }
    
    // Other database errors
    console.error("Database error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}