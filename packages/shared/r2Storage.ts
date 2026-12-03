import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

function getR2Config() {
  const accountId = (process.env.CLOUDFLARE_R2_ACCOUNT_ID || "").trim();
  const accessKeyId = (process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || "").trim();
  const bucketName = (process.env.CLOUDFLARE_R2_BUCKET_NAME || "qafnest-videos").trim();
  const publicUrl = (process.env.CLOUDFLARE_R2_PUBLIC_URL || "").trim().replace(/\/$/, "");

  return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl };
}

export function isR2Configured(): boolean {
  const cfg = getR2Config();
  return Boolean(cfg.accountId && cfg.accessKeyId && cfg.secretAccessKey && cfg.bucketName && cfg.publicUrl);
}

let cachedR2Client: S3Client | null = null;

export function getR2Client(): S3Client | null {
  if (cachedR2Client) return cachedR2Client;
  const cfg = getR2Config();
  if (!cfg.accountId || !cfg.accessKeyId || !cfg.secretAccessKey) return null;

  cachedR2Client = new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return cachedR2Client;
}

export function buildR2VideoObjectKey(hostId: string, filename: string): string {
  const safeHost = hostId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "host";
  const extMatch = filename.toLowerCase().match(/\.(mp4|webm|mov)$/);
  const ext = extMatch ? extMatch[1] : "mp4";
  const rand = Math.random().toString(36).slice(2, 10);
  return `properties/${safeHost}/${Date.now()}-${rand}.${ext}`;
}

export async function createR2PresignedVideoUpload(params: {
  hostId: string;
  filename: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<{ uploadUrl: string; publicUrl: string; key: string } | null> {
  if (!ALLOWED_VIDEO_MIME_TYPES.has(params.contentType)) {
    throw new Error("Unsupported video format. Allowed: MP4, WebM, MOV.");
  }

  const client = getR2Client();
  const cfg = getR2Config();
  if (!client || !cfg.publicUrl) return null;

  const key = buildR2VideoObjectKey(params.hostId, params.filename);
  const command = new PutObjectCommand({
    Bucket: cfg.bucketName,
    Key: key,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: Math.min(900, Math.max(60, params.expiresInSeconds || 300)),
  });

  return {
    uploadUrl,
    publicUrl: `${cfg.publicUrl}/${key}`,
    key,
  };
}

export async function deleteR2Object(key: string): Promise<boolean> {
  const client = getR2Client();
  const cfg = getR2Config();
  if (!client || !key) return false;
  try {
    await client.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucketName,
        Key: key,
      })
    );
    return true;
  } catch {
    return false;
  }
}
