# Cloudflare R2 ভিডিও স্টোরেজ সেটআপ গাইড (QafNest — স্টেপ বাই স্টেপ)

এই গাইডটি অনুসরণ করে আপনি **Cloudflare R2**-তে ফ্রিতে **১০ GB স্টোরেজ** ও **শূন্য ব্যান্ডউইথ খরচে ($0 Egress)** প্রপার্টি ভিডিও হোস্টিংয়ের জন্য বাকেট ও API কী তৈরি করতে পারবেন।

---

## ধাপ ১: Cloudflare R2 চালু করুন ও বাকেট তৈরি করুন
1. ব্রাউজারে যান: **https://dash.cloudflare.com** এবং আপনার অ্যাকাউন্টে লগইন করুন।
2. বাম দিকের সাইডবার থেকে **R2 Object Storage** (অথবা **R2**)-এ ক্লিক করুন।
   - *(প্রথমবার R2 চালু করলে Cloudflare-এ ফ্রি প্ল্যান অ্যাক্টিভেট করার স্ক্রিন আসতে পারে—সেটি সম্পন্ন করুন।)*
3. **Create bucket** বাটনে ক্লিক করুন:
   - **Bucket name:** `qafnest-videos`
   - **Location:** **Automatic** (অথবা Middle East / Europe কাছাকাছি লোকেশন)
   - **Default Storage Class:** **Standard**
4. **Create bucket** ক্লিক করুন।

---

## ধাপ ২: Public Access ও CORS সেট করুন (ভিডিও প্লে ও আপলোডের জন্য)
বাকেট তৈরি হয়ে গেলে `qafnest-videos` বাকেটটি খুলুন এবং **Settings** ট্যাবে যান:

### ক. Public Access চালু করুন:
- **Public Development URL** (অথবা **Custom Domains**) সেকশনে যান।
- দ্রুত শুরু করতে **R2.dev subdomain → Allow Access** চালু করুন (একটি URL পাবেন, যেমন: `https://pub-xxxxxxxxxxxx.r2.dev`)।
- *(অথবা চাইলে আপনার `qafnest.com` ডোমেইনের অধীনে Custom Domain যেমন `videos.qafnest.com` যুক্ত করতে পারেন।)*
- এই Public URL-টি কপি করে রাখুন (`CLOUDFLARE_R2_PUBLIC_URL`)।

### খ. CORS Policy যোগ করুন (ব্রাউজার থেকে সরাসরি ভিডিও আপলোডের জন্য):
- একই **Settings** ট্যাবে নিচে **CORS Policy** সেকশনে **Add CORS policy** ক্লিক করে নিচের JSON বসান এবং **Save** করুন:

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:3002",
      "http://localhost:3003",
      "https://www.qafnest.com",
      "https://host.qafnest.com",
      "https://admin.qafnest.com"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## ধাপ ৩: R2 API Token ও Account ID সংগ্রহ করুন
1. বাম সাইডবারে আবার **R2 Object Storage → Overview**-এ যান।
2. ডান পাশে **Account Details** বক্সে আপনার **Account ID** দেখতে পাবেন—এটি কপি করুন (`CLOUDFLARE_R2_ACCOUNT_ID`)।
3. এরপর ডান পাশের **Manage R2 API Tokens** লিংকে ক্লিক করুন → **Create API Token**।
4. নিচের সেটিংস দিন:
   - **Token name:** `qafnest-r2-video-token`
   - **Permissions:** **Object Read & Write**
   - **Specify bucket(s):** **Apply to specific buckets only** → `qafnest-videos` সিলেক্ট করুন
   - **TTL:** **Forever**
5. **Create API Token** ক্লিক করুন।
6. পরের স্ক্রিনে ২টি সিক্রেট দেখাবে—একসাথে কপি করে রাখুন (পরে আর দেখাবে না):
   - **Access Key ID** (`CLOUDFLARE_R2_ACCESS_KEY_ID`)
   - **Secret Access Key** (`CLOUDFLARE_R2_SECRET_ACCESS_KEY`)

---

## ধাপ ৪: `.env.local` ও Vercel-এ বসানো
`apps/host/.env.local` এবং `apps/guest/.env.local` (এবং লাইভ Vercel Environment Variables)-এ নিচের ৫টি ভেরিয়েবল বসান:

```env
CLOUDFLARE_R2_ACCOUNT_ID="আপনার-account-id"
CLOUDFLARE_R2_ACCESS_KEY_ID="আপনার-access-key-id"
CLOUDFLARE_R2_SECRET_ACCESS_KEY="আপনার-secret-access-key"
CLOUDFLARE_R2_BUCKET_NAME="qafnest-videos"
CLOUDFLARE_R2_PUBLIC_URL="https://pub-xxxxxxxxxxxx.r2.dev"
```

---

## ধাপ ৫: কোডে ইন্টিগ্রেশন (আমি রেডি করে রাখছি)
আমি ইতিমধ্যে প্রজেক্টে Cloudflare R2 ক্লায়েন্ট ও Presigned Upload হেল্পার তৈরি করে দিচ্ছি। আপনি উপরের ৫টি মান `.env.local`-এ বসিয়ে জানালেই হোস্ট প্রপার্টি আপলোড ও গেস্ট ভিডিও প্লেয়ার সরাসরি চালু হয়ে যাবে।
