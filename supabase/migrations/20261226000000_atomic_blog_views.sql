-- Migration: Atomic Blog View Counter (race-condition-free across serverless instances)
-- Replaces full cms-blogs.json rewrites on every view with an atomic Postgres upsert RPC.

CREATE TABLE IF NOT EXISTS public.blog_views (
  slug TEXT PRIMARY KEY,
  views BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.blog_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read blog_views" ON public.blog_views;
CREATE POLICY "Public read blog_views"
  ON public.blog_views
  FOR SELECT
  USING (true);

CREATE OR REPLACE FUNCTION public.increment_blog_view(p_slug TEXT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_views BIGINT;
  v_clean_slug TEXT := lower(trim(coalesce(p_slug, '')));
BEGIN
  IF v_clean_slug = '' THEN
    RETURN 0;
  END IF;

  INSERT INTO public.blog_views (slug, views, updated_at)
  VALUES (v_clean_slug, 1, timezone('utc'::text, now()))
  ON CONFLICT (slug) DO UPDATE
    SET views = public.blog_views.views + 1,
        updated_at = timezone('utc'::text, now())
  RETURNING views INTO v_views;

  RETURN coalesce(v_views, 1);
END;
$$;

REVOKE ALL ON FUNCTION public.increment_blog_view(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_blog_view(TEXT) TO service_role;
