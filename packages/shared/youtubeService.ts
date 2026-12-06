const YT_TOKEN_URL = "https://oauth2.googleapis.com/token";
const YT_UPLOAD_URL =
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";

export const QAFNEST_YOUTUBE_TITLE_PREFIX = "QafNest · ";
export const YOUTUBE_VIDEO_TITLE_MAX_LENGTH = 100;

export function buildQafNestYouTubeTitle(title: string): string {
  return `${QAFNEST_YOUTUBE_TITLE_PREFIX}${title.trim()}`;
}

export function isValidQafNestYouTubeTitle(title: unknown): title is string {
  if (typeof title !== "string") return false;
  return (
    title.startsWith(QAFNEST_YOUTUBE_TITLE_PREFIX) &&
    title.slice(QAFNEST_YOUTUBE_TITLE_PREFIX.length).trim().length > 0 &&
    Array.from(title).length <= YOUTUBE_VIDEO_TITLE_MAX_LENGTH
  );
}

export function isYouTubeConfigured(): boolean {
  const clientId = (process.env.YOUTUBE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.YOUTUBE_REFRESH_TOKEN || "").trim();
  return Boolean(clientId && clientSecret && refreshToken);
}

export function extractYouTubeVideoId(input?: string | null): string | null {
  const raw = String(input || "").trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] || "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live");
      if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildYouTubeEmbedUrl(input?: string | null): string | null {
  const id = extractYouTubeVideoId(input);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
}

export function getYouTubeThumbnailUrl(input?: string | null): string | null {
  const id = extractYouTubeVideoId(input);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export async function getYouTubeAccessToken(): Promise<string> {
  const clientId = (process.env.YOUTUBE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.YOUTUBE_REFRESH_TOKEN || "").trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("YouTube OAuth credentials are not configured.");
  }

  const res = await fetch(YT_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }).toString(),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
    error?: string;
  };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `OAuth token exchange failed (${res.status}).`);
  }
  return data.access_token;
}

export async function createYouTubeResumableUploadUrl(params: {
  title: string;
  description?: string;
  privacyStatus?: "unlisted" | "public" | "private";
  mimeType: string;
  fileSize?: number;
  origin?: string;
}): Promise<{ uploadUrl: string }> {
  if (!isValidQafNestYouTubeTitle(params.title)) {
    throw new Error("YouTube title must include the QafNest prefix and be 100 characters or fewer.");
  }

  const accessToken = await getYouTubeAccessToken();
  const defaultPrivacy = (process.env.YOUTUBE_DEFAULT_PRIVACY || "unlisted").trim().toLowerCase();
  const privacyStatus =
    params.privacyStatus ||
    (defaultPrivacy === "public" || defaultPrivacy === "private" ? defaultPrivacy : "unlisted");

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json; charset=UTF-8",
    "X-Upload-Content-Type": params.mimeType || "video/mp4",
  };
  if (params.fileSize && params.fileSize > 0) {
    headers["X-Upload-Content-Length"] = String(Math.floor(params.fileSize));
  }
  if (params.origin) {
    headers.Origin = params.origin;
  }

  const res = await fetch(YT_UPLOAD_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      snippet: {
        title: params.title,
        description: (params.description || "Uploaded via QafNest Host Partner Portal").slice(0, 4500),
        categoryId: "19",
      },
      status: {
        privacyStatus,
        selfDeclaredMadeForKids: false,
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`YouTube upload session failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const uploadUrl = res.headers.get("location") || "";
  if (!uploadUrl) {
    throw new Error("YouTube did not return a resumable upload Location header.");
  }

  return { uploadUrl };
}

export async function uploadVideoBufferToYouTube(params: {
  title: string;
  description?: string;
  privacyStatus?: "unlisted" | "public" | "private";
  mimeType: string;
  buffer: ArrayBuffer | Uint8Array;
}): Promise<{ videoId: string; watchUrl: string; embedUrl: string }> {
  const bytes = params.buffer instanceof Uint8Array ? params.buffer : new Uint8Array(params.buffer);
  const { uploadUrl } = await createYouTubeResumableUploadUrl({
    title: params.title,
    description: params.description,
    privacyStatus: params.privacyStatus,
    mimeType: params.mimeType,
    fileSize: bytes.byteLength,
  });

  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": params.mimeType || "video/mp4",
      "Content-Length": String(bytes.byteLength),
    },
    body: bytes as unknown as BodyInit,
  });

  const data = (await uploadRes.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!uploadRes.ok || !data.id) {
    throw new Error(data.error?.message || `YouTube video upload failed (${uploadRes.status}).`);
  }

  return {
    videoId: data.id,
    watchUrl: `https://www.youtube.com/watch?v=${data.id}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${data.id}?rel=0&modestbranding=1&playsinline=1`,
  };
}
