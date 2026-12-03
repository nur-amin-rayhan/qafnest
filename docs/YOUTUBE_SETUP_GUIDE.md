# YouTube ভিডিও আপলোড ও এমবেড সেটআপ গাইড (QafNest — স্টেপ বাই স্টেপ)

এই গাইডটি অনুসরণ করে আপনি **YouTube Data API v3** ও আপনার নিজের **YouTube চ্যানেল** কানেক্ট করতে পারবেন—যাতে হোস্টরা QafNest থেকে ভিডিও আপলোড দিলে তা সরাসরি আপনার YouTube চ্যানেলে সেভ হয় এবং গেস্টরা কোনো রিডাইরেক্ট ছাড়াই QafNest অ্যাপের ভেতরেই ভিডিও প্লে করতে পারে।

---

## ধাপ ১: Google Cloud-এ YouTube Data API v3 চালু করুন
1. ব্রাউজারে যান: **https://console.cloud.google.com**
2. ওপরের প্রজেক্ট ড্রপডাউন থেকে আপনার প্রজেক্ট সিলেক্ট করুন (অথবা **New Project** → নাম দিন `QafNest-YouTube` → **Create**)।
3. বাম মেনু থেকে **APIs & Services → Library**-এ যান।
4. সার্চ বক্সে লিখুন **`YouTube Data API v3`** → ক্লিক করে **Enable** বাটনে চাপুন।

---

## ধাপ ২: OAuth Consent Screen সেটআপ করুন
1. বাম মেনু থেকে **APIs & Services → OAuth consent screen** (অথবা **Google Auth Platform → Branding / Audience**)-এ যান।
2. **User Type:** **External** সিলেক্ট করে **Create** করুন।
3. প্রয়োজনীয় তথ্য দিন:
   - **App name:** `QafNest`
   - **User support email:** আপনার চ্যানেলের ইমেইল
   - **Developer contact information:** আপনার ইমেইল
4. **Scopes** ধাপে যান → **Add or Remove Scopes** → নিচের স্কোপটি যোগ করুন:
   - `https://www.googleapis.com/auth/youtube.upload`
   - *(ঐচ্ছিক, ভিডিও ম্যানেজ/ডিলিট করতে চাইলে: `https://www.googleapis.com/auth/youtube`)*
5. **Test users** ধাপে গিয়ে **+ ADD USERS** ক্লিক করে **আপনার YouTube চ্যানেলের Gmail ঠিকানাটি** যোগ করুন এবং **Save** করুন।

---

## ধাপ ৩: OAuth 2.0 Client ID ও Client Secret তৈরি করুন
1. বাম মেনু থেকে **APIs & Services → Credentials**-এ যান।
2. ওপরে **+ CREATE CREDENTIALS → OAuth client ID** ক্লিক করুন।
3. নিচের তথ্য দিন:
   - **Application type:** **Web application**
   - **Name:** `QafNest YouTube Uploader`
   - **Authorized redirect URIs → + ADD URI:**  
     `https://developers.google.com/oauthplayground`
4. **Create** ক্লিক করুন।
5. স্ক্রিনে পাওয়া **Client ID** এবং **Client Secret** কপি করে রাখুন।

---

## ধাপ ৪: আপনার চ্যানেলের Refresh Token সংগ্রহ করুন (একবারই করতে হবে)
1. ব্রাউজারে যান: **https://developers.google.com/oauthplayground**
2. ডান পাশের ওপরের **Settings (⚙️ গিয়ার আইকন)**-এ ক্লিক করুন:
   - **Use your own OAuth credentials** বক্সে টিক দিন।
   - আপনার **OAuth Client ID** এবং **OAuth Client secret** বসান।
3. বাম পাশে **Step 1: Select & authorize APIs**-এর নিচে ইনপুট বক্সে পেস্ট করুন:  
   `https://www.googleapis.com/auth/youtube.upload`
4. **Authorize APIs** ক্লিক করুন এবং **আপনার YouTube চ্যানেলের Google অ্যাকাউন্ট** দিয়ে সাইন ইন ও **Allow** করুন। *(Google "App isn't verified" দেখালে **Continue** ক্লিক করুন, কারণ আপনি নিজেই Test User।)*
5. **Step 2: Exchange authorization code for tokens**-এ **Exchange authorization code for tokens** বাটনে ক্লিক করুন।
6. পাওয়া **`Refresh token`**-টি কপি করে রাখুন।

---

## ধাপ ৫: `.env.local` ও Vercel Environment Variables-এ বসানো
`apps/host/.env.local` এবং `apps/guest/.env.local` (এবং লাইভ Vercel-এ) নিচের ভেরিয়েবলগুলো যোগ করুন:

```env
YOUTUBE_CLIENT_ID="আপনার-client-id"
YOUTUBE_CLIENT_SECRET="আপনার-client-secret"
YOUTUBE_REFRESH_TOKEN="আপনার-refresh-token"
YOUTUBE_DEFAULT_PRIVACY="unlisted"
```

---

## ধাপ ৬: প্রোডাকশন (লাইভ) ব্যবহারের গুরুত্বপূর্ণ ২টি নোট
1. **Unlisted / Public ভিডিও অডিট:** নতুন বা আনভেরিফাইড API প্রজেক্ট থেকে আপলোড করা ভিডিও YouTube নিরাপত্তার জন্য স্বয়ংক্রিয়ভাবে `Private` করে দেয় (`Private` ভিডিও অন্য গেস্টরা দেখতে পারে না)। লাইভ করার আগে Google Cloud / YouTube API Services-এ **YouTube API Compliance Audit & Quota Form** সাবমিট করলে আপনার আপলোডগুলো স্থায়ীভাবে `Unlisted` বা `Public` হয়ে থাকবে।
2. **দৈনিক কোটা লিমিট:** ডিফল্ট ফ্রি কোটা **১০,০০০ ইউনিট/দিন** (প্রতি ভিডিও আপলোডে ১,৬০০ ইউনিট = দিনে সর্বোচ্চ ~৬টি ভিডিও)। বেশি আপলোডের প্রয়োজন হলে একই অডিট ফর্মে ফ্রি Quota Increase চাইতে পারবেন।

---

## ধাপ ৭: Google Verification Center সাবমিশন (`Fix the issue`)

`Verification Center → Prepare for verification` পেজে লাল সতর্কবার্তার ডান পাশে **`Fix the issue`** ক্লিক করে নিচের ধাপগুলো সম্পন্ন করুন:

### ১. ৪০–৬০ সেকেন্ডের Demo Video রেকর্ড করে YouTube-এ (`Unlisted`) আপলোড করুন:
- ব্রাউজারের ওপরের **URL বার (`client_id=...` সহ)** যেন পরিষ্কার দেখা যায়।
- Google OAuth স্ক্রিনের ভাষা **English (United States)** রেখে `Allow / Continue` দেখান।
- এরপর QafNest Host Portal-এর **Photos → Property Video Tour** সেকশনে একটি ভিডিও আপলোড ও প্রিভিউ দেখান।
- ভিডিওটি আপনার YouTube চ্যানেলে **Unlisted** করে আপলোড করুন এবং `https://www.youtube.com/watch?v=...` লিংকটি কপি করুন।

### ২. `Scope justification` ঘরে পেস্ট করুন:
```text
QafNest (https://www.qafnest.com) is a vacation rental platform in Saudi Arabia. We use the https://www.googleapis.com/auth/youtube.upload scope strictly to upload property walkthrough and tour videos submitted by verified property hosts on our Host Portal directly to QafNest's official corporate YouTube channel as unlisted videos, so guests can watch property tours embedded on listing pages. Only QafNest's own official account authorizes this scope; we do not request access to external users' YouTube channels.
```

### ৩. `Demo video link` ঘরে:
- আপনার আপলোড করা `Unlisted` YouTube ডেমো ভিডিওর লিংক দিন এবং **Save** করুন।

### ৪. নিচের `Additional info` বক্সে পেস্ট করে `Confirm` করুন:
```text
QafNest uses YouTube Data API v3 exclusively for server-side uploads of property tour videos to QafNest's own official YouTube channel (qafnest@gmail.com). External hosts and guests on QafNest never sign in via Google OAuth for YouTube access. The attached YouTube demo video shows the complete OAuth consent screen (with visible client_id in English) and the property tour upload flow.
```

> **টিপস (Branding Summary):** আপনার প্রজেক্টে `/privacy-policy` ও `/terms-and-conditions` দুটো পেজই চালু আছে। চাইলে Branding-এ **App name** হিসেবে `QafNest` এবং লিংকগুলোতে `https://www.qafnest.com/en/privacy-policy` ও `https://www.qafnest.com/en/terms-and-conditions` দিলে Google রিভিউয়ারদের রিডাইরেক্ট ছাড়াই সরাসরি পেজ খুলবে।


---

*উপরের ৪টি এনভায়রনমেন্ট ভেরিয়েবল তৈরি করে `.env.local`-এ বসিয়ে আমাকে বললেই আমি হোস্ট প্রপার্টি ভিডিও আপলোড API এবং গেস্ট পোর্টালে রিডাইরেক্ট-ছাড়া ইন-অ্যাপ YouTube প্লেয়ার যুক্ত করে দেব।*
