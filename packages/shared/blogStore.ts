import path from "path";
import { BlogSeoConfig, SharedBlogPost } from "./blogTypes";
import { hydrateSharedJsonFile, readSharedJsonFile, writeSharedJsonFile } from "./serverJsonStore";
import bundledBlogsData from "./data/cms-blogs.json";

export type { BlogSeoConfig, SharedBlogPost };

const BLOGS_FILE_NAME = "cms-blogs.json";

export const INITIAL_SHARED_BLOGS: SharedBlogPost[] = Array.isArray(bundledBlogsData)
  ? (bundledBlogsData as unknown as SharedBlogPost[])
  : [];

function normalizeBlogArray(parsed: unknown): SharedBlogPost[] {
  if (Array.isArray(parsed)) {
    return parsed as SharedBlogPost[];
  }
  return [];
}

export function getAllBlogs(): SharedBlogPost[] {
  return readSharedJsonFile<SharedBlogPost[]>(
    BLOGS_FILE_NAME,
    () => INITIAL_SHARED_BLOGS,
    normalizeBlogArray,
    [path.resolve(__dirname, "./data")]
  );
}

/**
 * Hydrates CMS blogs from remote shared state (Supabase) with automatic fallback
 * to the bundled packages/shared/data/cms-blogs.json store when offline.
 */
export async function loadHydratedBlogs(): Promise<SharedBlogPost[]> {
  const bundledFallback = () =>
    readSharedJsonFile<SharedBlogPost[]>(
      BLOGS_FILE_NAME,
      () => INITIAL_SHARED_BLOGS,
      normalizeBlogArray,
      [path.resolve(__dirname, "./data")]
    );
  return hydrateSharedJsonFile<SharedBlogPost[]>(
    BLOGS_FILE_NAME,
    bundledFallback,
    normalizeBlogArray,
    [path.resolve(__dirname, "./data")]
  );
}

export function getBlogBySlug(slug: string): SharedBlogPost | null {
  const blogs = getAllBlogs();
  const cleanSlug = slug.toLowerCase();
  if (cleanSlug === "jeddah-beachfront-villas-guide") {
    return blogs.find((b) => b.slug.toLowerCase() === "obhur-private-beach-villas-jeddah-coastal-living") || null;
  }
  return blogs.find((b) => b.slug.toLowerCase() === cleanSlug) || null;
}

export function getBlogById(id: string): SharedBlogPost | null {
  const blogs = getAllBlogs();
  return blogs.find((b) => b.id === id) || null;
}

export function saveBlog(post: SharedBlogPost): boolean {
  const blogs = [...getAllBlogs()];
  const existingIndex = blogs.findIndex((b) => b.id === post.id);
  const now = new Date().toISOString();

  if (existingIndex >= 0) {
    blogs[existingIndex] = {
      ...post,
      updatedAt: now,
    };
  } else {
    blogs.unshift({
      ...post,
      createdAt: post.createdAt || now,
      updatedAt: now,
    });
  }

  return writeSharedJsonFile(BLOGS_FILE_NAME, blogs);
}

export function deleteBlog(id: string): boolean {
  const filtered = getAllBlogs().filter((b) => b.id !== id);
  return writeSharedJsonFile(BLOGS_FILE_NAME, filtered);
}
