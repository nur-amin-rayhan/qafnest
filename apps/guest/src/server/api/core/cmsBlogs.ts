import { NextResponse, type NextRequest } from "next/server";
import { getAllBlogs, getBlogBySlug, loadHydratedBlogs } from "@qafnest/shared/blogStore";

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
