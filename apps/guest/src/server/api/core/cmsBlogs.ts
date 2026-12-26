import { NextResponse, type NextRequest } from "next/server";
import { getAllBlogs, getBlogBySlug, loadHydratedBlogs, saveBlog } from "@qafnest/shared/blogStore";
import { persistSharedJsonFile } from "@qafnest/shared/serverJsonStore";

function getSupabaseRestConfig(): { url: string; serviceKey: string } | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function fetchAtomicViewCounts(): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  const cfg = getSupabaseRestConfig();
  if (!cfg) return map;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/blog_views?select=slug,views`, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return map;
    const rows = (await res.json()) as Array<{ slug?: string; views?: number }>;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row?.slug && typeof row.views === "number" && Number.isFinite(row.views)) {
          map.set(row.slug.toLowerCase(), row.views);
        }
      }
    }
  } catch {
    // Non-fatal: fall back to views stored in cms-blogs.json
  }
  return map;
}

async function incrementBlogViewAtomic(slug: string): Promise<number | null> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/increment_blog_view`, {
      method: "POST",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ p_slug: slug.toLowerCase() }),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const val = await res.json();
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) && num >= 0 ? num : null;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context?: { params?: { postSlug?: string } }
) {
  try {
    const [hydrated, atomicViews] = await Promise.all([
      loadHydratedBlogs(),
      fetchAtomicViewCounts(),
    ]);
    const blogsSource = hydrated.length > 0 ? hydrated : getAllBlogs();

    const mergeViews = <T extends { slug: string; views?: number }>(b: T): T => {
      const atomic = atomicViews.get(b.slug.toLowerCase());
      if (atomic === undefined) return b;
      return { ...b, views: Math.max(atomic, typeof b.views === "number" ? b.views : 0) };
    };

    const searchParams = request.nextUrl?.searchParams ?? new URL(request.url).searchParams;
    const rawQuerySlug = searchParams.get("postSlug") || searchParams.get("slug");
    // Guard against Vercel [...slug] catch-all injecting the route path "cms/blogs" into ?slug
    const cleanQuerySlug =
      rawQuerySlug && rawQuerySlug !== "cms/blogs" && !rawQuerySlug.includes("/")
        ? rawQuerySlug.trim()
        : "";
    const targetSlug = (context?.params?.postSlug || cleanQuerySlug || "").trim();

    if (targetSlug) {
      const blog =
        blogsSource.find(
          (b) => b && b.slug.toLowerCase() === targetSlug.toLowerCase()
        ) || getBlogBySlug(targetSlug);
      if (!blog || blog.status === "draft") {
        return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
      }
      return NextResponse.json(mergeViews(blog), { headers: { "Cache-Control": "no-store" } });
    }

    const blogs = blogsSource.filter((b) => b && b.status !== "draft").map(mergeViews);
    return NextResponse.json(blogs, { headers: { "Cache-Control": "no-store" } });
  } catch (err: unknown) {
    console.error("[cmsBlogs] load error:", err);
    return NextResponse.json({ error: "Failed to load blog posts." }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context?: { params?: { postSlug?: string } }
) {
  try {
    const body = (await request.json().catch(() => ({}))) as { slug?: string; action?: string };
    const targetSlug = (context?.params?.postSlug || body.slug || "").trim();
    if (!targetSlug) {
      return NextResponse.json({ error: "Missing blog slug" }, { status: 400 });
    }

    const hydrated = await loadHydratedBlogs();
    const blogsSource = hydrated.length > 0 ? hydrated : getAllBlogs();
    const blog = blogsSource.find(
      (b) => b && b.slug.toLowerCase() === targetSlug.toLowerCase()
    );
    if (!blog || blog.status === "draft") {
      return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
    }

    // Prefer atomic Postgres RPC (zero race conditions, no full JSON rewrite)
    const atomicViews = await incrementBlogViewAtomic(blog.slug);
    if (atomicViews !== null) {
      return NextResponse.json({
        ok: true,
        slug: blog.slug,
        views: atomicViews,
        mode: "atomic_rpc",
      });
    }

    // Graceful fallback to shared JSON state if SQL migration has not yet been applied
    const nextViews =
      (typeof blog.views === "number" && Number.isFinite(blog.views) ? blog.views : 0) + 1;
    saveBlog({ ...blog, views: nextViews });
    await persistSharedJsonFile("cms-blogs.json", getAllBlogs()).catch(() => {});

    return NextResponse.json({
      ok: true,
      slug: blog.slug,
      views: nextViews,
      mode: "shared_state_fallback",
    });
  } catch (err: unknown) {
    console.error("[cmsBlogs] view increment error:", err);
    return NextResponse.json({ error: "Failed to record view." }, { status: 500 });
  }
}
