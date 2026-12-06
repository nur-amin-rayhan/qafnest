import { NextRequest, NextResponse } from "next/server";
import { verifyHostSession } from "@/lib/auth/serverAuth";
import { checkDistributedRateLimit } from "@qafnest/shared/rateLimiter";
import {
  createYouTubeResumableUploadUrl,
  isYouTubeConfigured,
  isValidQafNestYouTubeTitle,
} from "@qafnest/shared/youtubeService";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const MAX_VIDEO_BYTES = 256 * 1024 * 1024 * 1024;

export async function GET(request: NextRequest) {
  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json({ code: "unauthorized", message: "Host authentication required." }, { status: 401 });
  }
  return NextResponse.json({ configured: isYouTubeConfigured() });
}

export async function POST(request: NextRequest) {
  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json({ code: "unauthorized", message: "Host authentication required." }, { status: 401 });
  }
  if (!isYouTubeConfigured()) {
    return NextResponse.json(
      { code: "youtube_not_configured", message: "YouTube channel credentials are not configured on the server." },
      { status: 503 }
    );
  }

  const rateLimit = await checkDistributedRateLimit(`youtube-upload:${authUser.id}`, 10, 60 * 60_000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { code: "rate_limited", message: "Video upload limit reached. Please wait before uploading more videos." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      title?: string;
      description?: string;
      mimeType?: string;
      fileSize?: number;
      privacyStatus?: "unlisted" | "public" | "private";
    };
    if (body.action !== "create_session") {
      return NextResponse.json({ code: "invalid_action", message: "Unsupported action." }, { status: 400 });
    }
    if (!isValidQafNestYouTubeTitle(body.title)) {
      return NextResponse.json({ code: "invalid_title", message: "Video title must start with QafNest and be 100 characters or fewer." }, { status: 400 });
    }
    const mimeType = (body.mimeType || "").toLowerCase();
    if (!ALLOWED_VIDEO_TYPES.has(mimeType)) {
      return NextResponse.json({ code: "invalid_mime", message: "Only MP4, WebM, and MOV videos are supported." }, { status: 400 });
    }
    if (!Number.isSafeInteger(body.fileSize) || !body.fileSize || body.fileSize < 1 || body.fileSize > MAX_VIDEO_BYTES) {
      return NextResponse.json({ code: "invalid_file_size", message: "The selected video file size is invalid." }, { status: 400 });
    }
    const privacyStatus = body.privacyStatus || "unlisted";
    if (!["unlisted", "public", "private"].includes(privacyStatus)) {
      return NextResponse.json({ code: "invalid_privacy", message: "Video visibility setting is invalid." }, { status: 400 });
    }

    const origin = request.headers.get("origin") || undefined;
    const { uploadUrl } = await createYouTubeResumableUploadUrl({
      title: body.title,
      description: body.description || "Property tour uploaded by its Host through QafNest.",
      mimeType,
      fileSize: body.fileSize,
      privacyStatus,
      origin,
    });
    return NextResponse.json({ success: true, uploadUrl });
  } catch (error) {
    console.error("[host youtube upload session] error:", error);
    return NextResponse.json(
      { code: "upload_session_failed", message: error instanceof Error ? error.message : "Could not start YouTube upload." },
      { status: 502 }
    );
  }
}
