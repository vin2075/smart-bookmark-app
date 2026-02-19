import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// PATCH - Update bookmark title only (not URL)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { title } = body;

  if (!title || typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const trimmedTitle = title.trim();

  // Check for duplicate title (excluding the current bookmark)
  const { data: existingTitle } = await supabase
    .from("bookmarks")
    .select("id, title")
    .eq("user_id", user.id)
    .eq("title", trimmedTitle)
    .neq("id", id)
    .maybeSingle();

  if (existingTitle) {
    return NextResponse.json({ 
      error: `A bookmark with the title "${trimmedTitle}" already exists` 
    }, { status: 409 });
  }

  // Only update title, and only if the bookmark belongs to this user
  const { data, error } = await supabase
    .from("bookmarks")
    .update({ title: trimmedTitle })
    .eq("id", id)
    .eq("user_id", user.id) // Security: user can only update their own bookmarks
    .select()
    .single();

  if (error) {
    // Check if it's a unique constraint violation
    if (error.code === '23505' && error.message.includes('idx_bookmarks_user_title')) {
      return NextResponse.json({ 
        error: `A bookmark with the title "${trimmedTitle}" already exists` 
      }, { status: 409 });
    }
    
    console.error("Database error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Bookmark not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}

// DELETE - Remove a bookmark
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id); // Security: user can only delete their own bookmarks

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}