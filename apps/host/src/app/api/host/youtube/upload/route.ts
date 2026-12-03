import { NextRequest, NextResponse } from "next/server";
import { verifyHostSession } from "@/lib/auth/serverAuth";
import { checkDistributedRateLimit } from "@qafnest/shared/rateLimiter";
import {
  createYouTubeResumableUploadUrl,
  isYouTubeConfigured,
  uploadVideoBufferToYouTube,
} from "@qafnest/shared/youtubeService";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_DIRECT_VIDEO_BYTES = 80 * 1024 * 1024; // 80 MB server-buffered cap

export async function GET(request: NextRequest) {
  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json({ code: "unauthorized", message: "Host authentication required." }, { status: 401 });
  }
  return NextResponse.json({
    configured: isYouTubeConfigured(),
  });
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

  const rl = await checkDistributedRateLimit(`youtube-upload:${authUser.id}`, 10, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "rate_limited", message: "Video upload limit reached. Please wait before uploading more videos." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const contentType = (request.headers.get("content-type") || "").toLowerCase();

    if (contentType.includes("application/json")) {
      const body = (await request.json().catch(() => ({}))) as {
        action?: string;
        title?: string;
        description?: string;
        mimeType?: string;
        fileSize?: number;
      };
      if (body.action === "create_session") {
        const title = (body.title || "QafNest Property Tour").trim();
        const origin = request.headers.get("origin") || undefined;
        const { uploadUrl } = await createYouTubeResumableUploadUrl({
          title,
          description: body.description || `Property tour uploaded on QafNest by Host ${authUser.id.slice(0, 8)}`,
          mimeType: body.mimeType || "video/mp4",
          fileSize: body.fileSize,
          origin,
        });
        return NextResponse.json({ success: true, uploadUrl });
      }
      return NextResponse.json({ code: "invalid_action", message: "Unsupported action." }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ code: "missing_file", message: "Video file is required." }, { status: 400 });
    }

    const mimeType = (file.type || "video/mp4").toLowerCase();
    if (!mimeType.startsWith("video/")) {
      return NextResponse.json(
        { code: "invalid_mime", message: "Only video files (MP4, WebM, MOV) are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_DIRECT_VIDEO_BYTES) {
      return NextResponse.json(
        { code: "file_too_large", message: "Video exceeds 80 MB limit. Please upload a shorter clip." },
        { status: 413 }
      );
    }

    const rawTitle = String(formData.get("title") || file.name.replace(/\.[^.]+$/, "") || "QafNest Property Tour").trim();
    const rawDesc = String(
      formData.get("description") || "Property video tour hosted on QafNest Luxury Stays."
    ).trim();

    const buffer = await file.arrayBuffer();
    const uploaded = await uploadVideoBufferToYouTube({
      title: `QafNest · ${rawTitle}`,
      description: rawDesc,
      mimeType,
      buffer,
    });

    return NextResponse.json({
      success: true,
      ...uploaded,
    });
  } catch (err) {
    console.error("[host youtube upload] error:", err);
    return NextResponse.json(
      {
        code: "upload_failed",
        message: err instanceof Error ? err.message : "Failed to upload video to YouTube.",
      },
      { status: 500 }
    );
  }
}
