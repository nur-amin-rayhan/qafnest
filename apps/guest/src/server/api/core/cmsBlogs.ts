import { NextResponse, type NextRequest } from "next/server";
import { getAllBlogs, getBlogBySlug, loadHydratedBlogs, saveBlog } from "@qafnest/shared/blogStore";
import { persistSharedJsonFile } from "@qafnest/shared/serverJsonStore";

export async function GET(
  request: NextRequest,
  context?: { params?: { postSlug?: string } }
) {
  try {
    const hydrated = await loadHydratedBlogs();
    const blogsSource = hydrated.length > 0 ? hydrated : getAllBlogs();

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
      return NextResponse.json(blog, { headers: { "Cache-Control": "no-store" } });
    }

    const blogs = blogsSource.filter((b) => b && b.status !== "draft");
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

    const nextViews = (typeof blog.views === "number" && Number.isFinite(blog.views) ? blog.views : 0) + 1;
    saveBlog({ ...blog, views: nextViews });
    await persistSharedJsonFile("cms-blogs.json", getAllBlogs()).catch(() => {});

    return NextResponse.json({ ok: true, slug: blog.slug, views: nextViews });
  } catch (err: unknown) {
    console.error("[cmsBlogs] view increment error:", err);
    return NextResponse.json({ error: "Failed to record view." }, { status: 500 });
  }
}
