# Google YouTube API ভেরিফিকেশন ও ডেমো ভিডিও গাইড (স্টেপ বাই স্টেপ)

এই গাইডটি অনুসরণ করে আপনি **QafNest Host Portal** ব্যবহার করে ৪০–৫০ সেকেন্ডের ডেমো ভিডিও রেকর্ড করতে এবং Google Cloud-এর **Verification Center**-এ একবারেই সফলভাবে সাবমিট করতে পারবেন।

---

## প্রস্তুতি ধাপ (রেকর্ডিং শুরু করার আগে ২ মিনিটের কাজ)

### ১. Google Cloud-এ Host Callback URL যোগ করুন
1. যান: **https://console.cloud.google.com/auth/clients**
2. আপনার **`QafNest YouTube Uploader`** ক্লায়েন্টে ক্লিক করুন।
3. নিচে **Authorized redirect URIs** সেকশনে **`+ Add URI`** ক্লিক করে এই ২টি লিংক যোগ করুন:
   ```text
   http://localhost:3001/api/auth/callback/youtube
   https://business.qafnest.com/api/auth/callback/youtube
   ```
   *(আপনার লাইভ হোস্ট পোর্টাল যদি `host.qafnest.com` হয়, তবে সেটিও যোগ করে রাখুন: `https://host.qafnest.com/api/auth/callback/youtube`)*
4. নিচে নীল **`Save`** বাটনে ক্লিক করুন।

### ২. ব্রাউজার ও ছোট টেস্ট ভিডিও প্রস্তুত রাখুন
- ব্রাউজার উইন্ডোটি ফুল-স্ক্রিন (F11) **করবেন না**—নরমাল ম্যাক্সিমাইজড অবস্থায় রাখুন যাতে **ব্রাউজারের ওপরের URL / Address Bar পুরোপুরি দেখা যায়**।
- আপনার কম্পিউটারে ৫–১০ সেকেন্ডের একটি ছোট রুম/প্রপার্টির `.mp4` ভিডিও ফাইল ডেস্কটপে রেডি রাখুন।
- Host Portal-এ আগে থেকেই সাইন-ইন করে রাখুন:
  - লোকাল: `http://localhost:3001/en/app/settings`
  - অথবা লাইভ ডিপ্লয় করার পর: `https://business.qafnest.com/en/app/settings`

---

## রেকর্ডিং ধাপ (মোট ৪০–৫০ সেকেন্ড স্ক্রিন রেকর্ড করুন)

Windows-এ **`Win + Alt + R`** চেপে (অথবা OBS / যেকোনো স্ক্রিন রেকর্ডার দিয়ে) রেকর্ডিং চালু করুন:

### অংশ ১: Host Settings থেকে Google OAuth ওপেন করা (০–১০ সেকেন্ড)
1. Host Portal-এর **Settings** পেজে গিয়ে **`Security`** ট্যাবে ক্লিক করুন।
2. নিচে স্ক্রল করে **`YouTube Video Tour Channel (OAuth 2.0)`** কার্ডটি দেখান।
3. **`Connect with Google OAuth`** বাটনে ক্লিক করুন।

### অংশ ২: URL বারে `client_id` দেখানো ও Allow করা (১০–২৫ সেকেন্ড)
1. ক্লিক করার সাথে সাথে Google-এর সাইন-ইন / অনুমোদন পেজ খুলবে।
2. **খুব গুরুত্বপূর্ণ:**
   - পেজের নিচে ভাষা বাংলা থাকলে ড্রপডাউন থেকে **`English (United States)`** করে নিন।
   - ব্রাউজারের ওপরের **URL / Address Bar**-এ মাউস নিয়ে ২–৩ সেকেন্ড থামুন যাতে `client_id=304505171352-...` লেখাটি ভিডিওতে পরিষ্কার ধরা পড়ে।
3. আপনার অফিশিয়াল অ্যাকাউন্ট (`qafnest@gmail.com`) সিলেক্ট করুন।
   - *(যদি `"Google hasn't verified this app"` আসে, তবে নিচে **`Advanced`** → **`Go to QafNest (unsafe)`** ক্লিক করুন।)*
4. স্ক্রিনে `Manage your YouTube videos` পারমিশন দেখিয়ে **`Continue` / `Allow`** বাটনে ক্লিক করুন।
5. ব্রাউজারটি ফিরে আসবে QafNest Host-এর **`✓ Official YouTube Channel Connected`** পেজে।

### অংশ ৩: প্রপার্টিতে ভিডিও আপলোড ও প্রিভিউ দেখানো (২৫–৫০ সেকেন্ড)
1. ওই কনফার্মেশন পেজের **`Go to My Properties →`** বাটনে ক্লিক করুন।
2. যেকোনো একটি প্রপার্টি **Edit** ওপেন করে **Photos** ধাপে যান (অথবা আগের ট্যাবে Photos ধাপ খোলা রাখলে সেখানে যান)।
3. **`Property Video Tour (Optional)`** বক্সে **`Upload Video File (MP4/MOV)`** ক্লিক করে আপনার ছোট `.mp4` ভিডিওটি সিলেক্ট করুন।
4. ভিডিওটি আপলোড হয়ে কার্ডের ভেতরে ইনলাইন প্রিভিউ চলে আসা পর্যন্ত দেখিয়ে **রেকর্ডিং বন্ধ (Stop)** করুন!

---

## সাবমিশন ধাপ (Google Verification Center-এ জমা দেওয়া)

### ১. ডেমো ভিডিওটি YouTube-এ আপলোড করুন
1. আপনার রেকর্ড করা ভিডিওটি **YouTube Studio** (`https://studio.youtube.com`)-তে আপলোড করুন।
2. Visibility হিসেবে **`Unlisted`** (অথবা `Public`) সিলেক্ট করুন—**কখনোই `Private` রাখবেন না**।
3. ভিডিওর লিংকটি কপি করুন (যেমন: `https://www.youtube.com/watch?v=xxxxxxxxxxx`)।

### ২. Google Cloud Verification Center পূরণ করুন
1. যান: **https://console.cloud.google.com/auth/verification/submit**
2. লাল বক্সের ডান পাশে **`Fix the issue`** বাটনে ক্লিক করুন।
3. **`Scope justification`** ঘরে নিচের ইংরেজি লেখাটি হুবহু কপি-পেস্ট করুন:

```text
QafNest (https://www.qafnest.com) is a vacation rental platform in Saudi Arabia. We use the https://www.googleapis.com/auth/youtube.upload scope strictly to upload property walkthrough and tour videos submitted by verified property hosts on our Host Portal directly to QafNest's official corporate YouTube channel as unlisted videos, so guests can watch property tours embedded inside QafNest listing pages. Only QafNest's own official account authorizes this scope; we do not request access to external users' YouTube channels.
```

4. **`Demo video link`** ঘরে আপনার `Unlisted` YouTube ডেমো ভিডিওর লিংকটি পেস্ট করে **`Save`** করুন।
5. এরপর মূল পেজের নিচে **`Additional info`** বক্সে নিচের লেখাটি পেস্ট করুন:

```text
QafNest uses YouTube Data API v3 exclusively for uploads of property tour videos to QafNest's own official corporate YouTube channel (qafnest@gmail.com). External hosts and guests on QafNest never sign in via Google OAuth for YouTube channel access. The attached YouTube demo video demonstrates the complete OAuth 2.0 authorization flow (in English with visible client_id in the browser address bar) from QafNest Host Settings followed by the property tour video upload flow.
```

6. নিচের নীল **`Confirm` / `Submit`** বাটনে ক্লিক করলেই ভেরিফিকেশনের জন্য জমা হয়ে যাবে!
