import { hydrateSharedJsonFile, persistSharedJsonFile } from "@qafnest/shared/serverJsonStore";
import { GOOGLE_LEGAL_POLICY_VERSION_MARKER } from "@qafnest/shared/googleYoutubeLegalContent";
import type {
  HostCmsContactUs,
  HostCmsFaq,
  HostCmsLegalPage,
  HostCmsLocalizedText,
  HostCmsWorkspace,
} from "./hostCmsTypes";

export type {
  HostCmsContactUs,
  HostCmsFaq,
  HostCmsLegalPage,
  HostCmsLocalizedText,
  HostCmsWorkspace,
};
export { sanitizeHostCmsHtml } from "./hostCmsTypes";

const DEFAULT_HOST_FAQS: HostCmsFaq[] = [
  {
    id: "host-faq-1",
    category: "onboarding",
    portal: "host",
    question: {
      en: "What documents and permits are required to list a property on QafNest Business?",
      ar: "ما المستندات والتصاريح المطلوبة لإدراج عقار على منصة أعمال قاف نست؟",
    },
    answer: {
      en: "Hosts must verify their Saudi National ID or Iqama via Nafath, provide an active Saudi Ministry of Tourism accommodation permit (or eligible private hospitality registration), and link a verified Saudi IBAN for automated payouts.",
      ar: "يجب على المضيف توثيق الهوية الوطنية أو الإقامة عبر نفاذ، وتوفير تصريح إقامة سياحية سارٍ من وزارة السياحة السعودية، وربط حساب آيبان سعودي موثق لاستلام المستحقات المالية.",
    },
    enabled: true,
    order: 1,
  },
  {
    id: "host-faq-2",
    category: "payouts",
    portal: "host",
    question: {
      en: "When and how do Hosts receive booking payouts?",
      ar: "متى وكيف يستلم المضيف مستحقاته المالية من الحجوزات؟",
    },
    answer: {
      en: "Payouts are released automatically via SAMA SARIE within 24 hours after the guest successfully checks in, minus the transparent platform service fee and applicable VAT. You can track all settlements and download statements directly from your Host Financials dashboard.",
      ar: "يتم تحويل المستحقات تلقائياً عبر نظام سريع (ساما) خلال 24 ساعة من تسجيل دخول الضيف بنجاح، بعد خصم رسوم المنصة وضريبة القيمة المضافة. يمكنك متابعة جميع التحويلات وتحميل الكشوفات من لوحة المالية للمضيف.",
    },
    enabled: true,
    order: 2,
  },
  {
    id: "host-faq-3",
    category: "calendar",
    portal: "host",
    question: {
      en: "How do I manage seasonal pricing, blocked dates, and instant vs. request bookings?",
      ar: "كيف أدير الأسعار الموسمية والتواريخ المغلقة ونظام الحجز الفوري أو بالطلب؟",
    },
    answer: {
      en: "From your Host Dashboard under Properties & Availability, you can set custom weekend or seasonal rates, block maintenance dates in real time, and choose between Instant Booking or Host Approval per listing.",
      ar: "من لوحة تحكم المضيف ضمن قسم العقارات والتوافر، يمكنك تحديد أسعار المواسم وعطلة نهاية الأسبوع، وإغلاق التواريخ غير المتاحة فوراً، والاختيار بين الحجز الفوري أو الحجز بموافقة المضيف لكل وحدة.",
    },
    enabled: true,
    order: 3,
  },
  {
    id: "host-faq-4",
    category: "protection",
    portal: "host",
    question: {
      en: "How does the Host Protection Program and security deposit work?",
      ar: "كيف يعمل برنامج حماية المضيف ومبلغ التأمين؟",
    },
    answer: {
      en: "Every guest is identity-verified before check-in. Hosts can require an on-site or pre-authorized security deposit and report property incidents with photo evidence within 24 hours of check-out for priority review under the Host Protection Program.",
      ar: "يتم التحقق من هوية كل ضيف قبل الوصول. ويمكن للمضيف تحديد مبلغ تأمين مسترد والإبلاغ عن أي أضرار موثقة بالصور خلال 24 ساعة من المغادرة لمراجعتها ضمن برنامج حماية المضيف.",
    },
    enabled: true,
    order: 4,
  },
  {
    id: "host-faq-5",
    category: "cancellations",
    portal: "host",
    question: {
      en: "What happens if a Host cancels a confirmed booking?",
      ar: "ما الإجراء المتبع في حال إلغاء المضيف لحجز مؤكد؟",
    },
    answer: {
      en: "Confirmed bookings are binding commitments. Unjustified host cancellations may incur a relocation fee to cover guest re-accommodation, affect Superhost eligibility, and temporarily pause listing visibility.",
      ar: "الحجوزات المؤكدة التزام تعاقدي. قد يترتب على الإلغاء غير المبرر من طرف المضيف رسوم تعويض لإعادة تسكين الضيف، وتأثير على تصنيف العقار وظهوره في نتائج البحث.",
    },
    enabled: true,
    order: 5,
  },
  {
    id: "host-faq-6",
    category: "compliance",
    portal: "host",
    question: {
      en: "How are ZATCA VAT invoices and smart-lock access codes handled?",
      ar: "كيف تتم معالجة فواتير زاتكا الضريبية ورموز الأقفال الذكية؟",
    },
    answer: {
      en: "QafNest automatically generates ZATCA-compliant tax invoices for platform fees and bookings. For properties with smart locks, dynamic check-in PINs are synced and delivered to verified guests prior to arrival.",
      ar: "تصدر منصة قاف نست فواتير ضريبية متوافقة مع هيئة الزكاة والضريبة والجمارك تلقائياً. وللوحدات المزودة بأقفال ذكية، يتم توليد وإرسال رمز الدخول المؤقت للضيف الموثق قبل موعد الوصول.",
    },
    enabled: true,
    order: 6,
  },
];

const DEFAULT_HOST_TERMS_PAGE: HostCmsLegalPage = {
  id: "leg-host-terms",
  title: { en: "Host Terms of Use", ar: "شروط استخدام منصة المضيفين" },
  slug: "host-terms-of-use",
  portal: "host",
  showSection: true,
  content: {
    en: `<div class="policy-rich-content space-y-8">
  <div class="policy-welcome-box p-6 rounded-2xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-800/30">
    <div class="flex items-center gap-3 mb-2">
      <span class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#4F2396] text-white text-sm font-bold">Q</span>
      <h3 class="text-base sm:text-lg font-bold text-[#4F2396] dark:text-purple-300">QafNest Business Charter · Host Partnership &amp; Governance</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      These Host Terms of Use establish a transparent, legally sound framework governing property listings, automated payouts, media integrations, and regulatory compliance on QafNest Business (<strong>business.qafnest.com</strong>), owned and operated by <strong>Qafnest Establishment</strong> (Branch: <strong>Qafnest Hotel &amp; Tourism Services Establishment</strong>, Commercial Registration &amp; License No. <strong>7037051153</strong>, ZATCA VAT Registration No. <strong>311864954200003</strong>, Registered Address: <strong>4056, Jeddah 22262-7446, Kingdom of Saudi Arabia</strong>), under the laws of the Kingdom of Saudi Arabia.
    </p>
  </div>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">1</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Acceptance &amp; Host Eligibility</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      By registering a host account or publishing a property listing on QafNest Business, you confirm that you are at least <strong>18 years of age</strong>, legally authorized to lease the listed unit in the Kingdom of Saudi Arabia, and hold all active permits required by the <strong>Saudi Ministry of Tourism</strong> and local municipalities.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">2</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Listing Accuracy, Availability &amp; Pricing</h3>
    </div>
    <ul class="list-disc ps-6 space-y-2 text-sm text-slate-700 dark:text-slate-300">
      <li><strong>Truthful Representation:</strong> Photos, video tours, amenities, map coordinates, house rules, and guest capacity limits must accurately reflect the property at all times.</li>
      <li><strong>Calendar Integrity:</strong> Hosts must maintain real-time availability calendars. Double bookings or stale availability resulting in guest displacement are subject to host-default penalties.</li>
      <li><strong>Transparent Pricing:</strong> Nightly rates, optional add-ons, and refundable security deposits must be clearly itemized prior to reservation confirmation.</li>
    </ul>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">3</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Commissions, SAMA SARIE Payouts &amp; ZATCA Tax Compliance</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      QafNest collects guest payments through licensed Saudi payment gateways (Mada, Visa, Mastercard, Apple Pay, STC Pay, Tabby, Tamara) and settles net host earnings directly to your verified Saudi IBAN via <strong>SAMA SARIE</strong> within 24 hours after guest check-in, less applicable platform commission and 15% VAT on service fees in compliance with ZATCA Phase 2 e-invoicing regulations.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">4</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Host Cancellations &amp; Guest Relocation Guarantee</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      Confirmed reservations are legally binding commitments. If a Host cancels without verified force majeure or fails to deliver check-in access, QafNest Operations will immediately re-accommodate the Guest and may offset verified relocation costs from upcoming host payouts or temporarily suspend listing visibility.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">5</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Safety, Smart Access &amp; Host Protection Program</h3>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2">
      <div class="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
        <h4 class="font-bold text-sm text-slate-900 dark:text-white mb-1">Smart Lock &amp; Turnover Readiness</h4>
        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Hosts must maintain working fire-safety hardware, hotel-grade sanitation, and reliable check-in access (including active Smart Lock PIN delivery where enabled).</p>
      </div>
      <div class="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
        <h4 class="font-bold text-sm text-slate-900 dark:text-white mb-1">24-Hour Damage Reporting</h4>
        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-400">Incident claims under the Host Protection Program must be submitted with timestamped photo evidence within 24 hours of check-out and prior to the next guest arrival.</p>
      </div>
    </div>
  </section>

  <div class="policy-google-strict-v4 policy-google-strict-v5 space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold text-xs">6</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">YouTube API Services, Video Tours &amp; Google Privacy</h3>
    </div>
    <div class="p-5 rounded-2xl border border-purple-200/80 dark:border-purple-500/30 bg-purple-50/40 dark:bg-purple-950/15 space-y-3">
      <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        QafNest integrates <a href="https://developers.google.com/youtube/terms/api-services-terms-of-service" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">YouTube API Services</a> using only the narrowest OAuth scope (<code>https://www.googleapis.com/auth/youtube.upload</code>) strictly on our backend servers to upload, host, and embed property walkthrough videos submitted by Hosts directly onto QafNest&apos;s official YouTube channel as unlisted videos—without accessing Hosts&apos; personal Google/YouTube accounts or selling, transferring, or disclosing Google user data to any third parties.
      </p>
      <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        Under Section III.A.1 of the YouTube API Services Developer Policies, by using QafNest or uploading, linking, or managing property tour videos on QafNest, <strong>you agree to be bound by the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">YouTube Terms of Service</a> (https://www.youtube.com/t/terms)</strong> and acknowledge the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">Google Privacy Policy</a> (https://policies.google.com/privacy). QafNest&apos;s use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">Google API Services User Data Policy</a>, including the <strong>Limited Use</strong> requirements. Full details are published in our <a href="https://www.qafnest.com/en/privacy-policy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">QafNest Privacy Policy</a>.
      </p>
    </div>
  </div>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">7</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">Data Protection &amp; Governing Law</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      Guest personal data shared with Hosts may only be processed to fulfill the confirmed stay in strict compliance with the <strong>Saudi Personal Data Protection Law (PDPL)</strong>. These Terms are governed by the laws of the Kingdom of Saudi Arabia, with unresolved disputes subject to the exclusive jurisdiction of the competent courts in Riyadh.
    </p>
  </section>
</div>`,
    ar: `<div class="policy-rich-content space-y-8">
  <div class="policy-welcome-box p-6 rounded-2xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-800/30">
    <div class="flex items-center gap-3 mb-2">
      <span class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#4F2396] text-white text-sm font-bold">Q</span>
      <h3 class="text-base sm:text-lg font-bold text-[#4F2396] dark:text-purple-300">ميثاق أعمال قاف نست · حوكمة شراكة المضيفين</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      تُرسي شروط الاستخدام هذه إطاراً قانونياً وتشغيلياً شفافاً ينظم إدراج الوحدات العقارية، التحويلات البنكية الآلية، تكامل الوسائط المرئية، والامتثال النظامي على منصة أعمال قاف نست (<strong>business.qafnest.com</strong>) المملوكة والمشغلة من قِبل <strong>مؤسسة قاف نست (Qafnest Establishment)</strong> — فرع <strong>مؤسسة قاف نست للخدمات الفندقية والسياحية</strong>، سجل تجاري وترخيص رقم <strong>7037051153</strong>، والرقم الضريبي <strong>311864954200003</strong>، العنوان المسجل: <strong>4056، جدة 22262-7446، المملكة العربية السعودية</strong> — وفق أنظمة المملكة العربية السعودية.
    </p>
  </div>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">١</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">القبول وأهلية المضيف النظامية</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      بتسجيل حساب مضيف أو نشر أي وحدة عقارية عبر أعمال قاف نست، فإنك تقر بأن عمرك لا يقل عن <strong>١٨ عاماً</strong>، وبأهليتك النظامية لتأجير الوحدة داخل المملكة العربية السعودية وحصولك على التصاريح السارية من <strong>وزارة السياحة</strong> والجهات البلدية المختصة.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">٢</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">دقة الإعلان، التوافر الفوري، وشفافية التسعير</h3>
    </div>
    <ul class="list-disc ps-6 space-y-2 text-sm text-slate-700 dark:text-slate-300">
      <li><strong>التمثيل الصادق:</strong> يجب أن تعكس الصور، الفيديوهات التعريفية، المرافق، الموقع الجغرافي، والقدرة الاستيعابية الواقع الفعلي للوحدة بدقة دائمة.</li>
      <li><strong>سلامة التقويم:</strong> يلتزم المضيف بتحديث جدول التوافر باستمرار، ويتحمل تبعات الحجوزات المزدوجة أو الإلغاء الناتج عن إهمال تحديث التقويم.</li>
      <li><strong>وضوح الأسعار:</strong> يجب الإفصاح المسبق عن السعر الليلي وأي خدمات إضافية أو مبلغ تأمين مسترد قبل إتمام الحجز.</li>
    </ul>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">٣</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">العمولات، تحويلات سريع (ساما)، والامتثال الضريبي لزاتكا</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      تحصّل قاف نست مدفوعات الضيوف عبر بوابات الدفع السعودية المرخصة، وتحوّل صافي مستحقات المضيف مباشرة إلى حساب الآيبان السعودي الموثق عبر نظام <strong>سريع (ساما)</strong> خلال ٢٤ ساعة من تسجيل دخول الضيف، بعد خصم عمولة المنصة وضريبة القيمة المضافة (١٥٪) وفق متطلبات المرحلة الثانية لهيئة الزكاة والضريبة والجمارك.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">٤</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">إلغاء المضيف وضمان إعادة تسكين الضيف</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      الحجوزات المؤكدة التزام تعاقدي ملزم. وفي حال إلغاء المضيف للحجز دون قوة قاهرة موثقة أو تعذر تسليم الوحدة، تتدخل عمليات قاف نست فوراً لتوفير بديل للضيف مع حق المنصة في خصم تكلفة إعادة التسكين من المستحقات القادمة أو تعليق الإعلان.
    </p>
  </section>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">٥</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">السلامة، الدخول الذكي، وبرنامج حماية المضيف</h3>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2">
      <div class="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
        <h4 class="font-bold text-sm text-slate-900 dark:text-white mb-1">جاهزية الأقفال الذكية والنظافة</h4>
        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-400">يلتزم المضيف بصيانة وسائل السلامة والنظافة الفندقية وجاهزية رموز الدخول الذكي قبل وصول كل ضيف.</p>
      </div>
      <div class="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
        <h4 class="font-bold text-sm text-slate-900 dark:text-white mb-1">توثيق المطالبات خلال ٢٤ ساعة</h4>
        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-400">تُرفع مطالبات التلفيات ضمن برنامج حماية المضيف مرفقة بالصور الموثقة خلال ٢٤ ساعة من المغادرة وقبل دخول الضيف التالي.</p>
      </div>
    </div>
  </section>

  <div class="policy-google-strict-v4 policy-google-strict-v5 space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold text-xs">٦</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">خدمات YouTube API والجولات المرئية وسياسة خصوصية Google</h3>
    </div>
    <div class="p-5 rounded-2xl border border-purple-200/80 dark:border-purple-500/30 bg-purple-50/40 dark:bg-purple-950/15 space-y-3">
      <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        تستخدم منصة قاف نست <a href="https://developers.google.com/youtube/terms/api-services-terms-of-service" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">خدمات YouTube API</a> بأضيق صلاحية لازمة (<code>https://www.googleapis.com/auth/youtube.upload</code>) حصرياً عبر خوادمنا الخلفية لرفع واستضافة وتضمين الفيديوهات التعريفية للعقارات على قناة قاف نست الرسمية كفيديوهات غير مدرجة (Unlisted)، دون الوصول إلى حسابات Google أو YouTube الشخصية للمضيفين أو مشاركة بياناتهم مع أي أطراف ثالثة.
      </p>
      <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        بموجب القسم (III.A.1) من سياسات مطوري YouTube API، فإن استخدامك لمنصة قاف نست أو رفعك أو إدارتك لأي فيديو عقاري عبر بوابة المضيفين يُعد موافقةً ملزمة على <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">شروط خدمة YouTube</a> (https://www.youtube.com/t/terms) وإقراراً بـ <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">سياسة خصوصية Google</a> و<a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">سياسة بيانات مستخدمي خدمات Google API</a> بما في ذلك متطلبات <strong>الاستخدام المحدود (Limited Use)</strong>، بالإضافة إلى <a href="https://www.qafnest.com/ar/privacy-policy" target="_blank" rel="noopener noreferrer" class="text-[#4F2396] dark:text-purple-300 font-semibold underline underline-offset-4">سياسة خصوصية قاف نست</a>.
      </p>
    </div>
  </div>

  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-[#4F2396] dark:text-purple-300 font-bold text-xs">٧</span>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white">حماية البيانات الشخصية والنظام الحاكم</h3>
    </div>
    <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      يُحظر استخدام بيانات الضيوف لأي غرض خارج نطاق تنفيذ الإقامة المؤكدة وفق <strong>نظام حماية البيانات الشخصية السعودي (PDPL)</strong>. تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص المحاكم المختصة في مدينة الرياض بالنظر في أي نزاع ينشأ عنها.
    </p>
  </section>
</div>`,
  },
};

export async function getServerHostCmsWorkspace(): Promise<HostCmsWorkspace> {
  try {
    const raw = await hydrateSharedJsonFile<Record<string, unknown>>(
      "cms-workspace-v2.json",
      () => ({})
    );
    const globals = (raw?.globals && typeof raw.globals === "object"
      ? raw.globals
      : {}) as Record<string, unknown>;

    const rawFaqs = Array.isArray(raw?.faqs) ? (raw.faqs as HostCmsFaq[]) : [];
    const hostScopedFaqs = rawFaqs
      .filter(
        (f) =>
          f.enabled !== false &&
          f.portal === "host" &&
          (f.question?.en || f.question?.ar)
      )
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

    const faqs = hostScopedFaqs.length > 0 ? hostScopedFaqs : DEFAULT_HOST_FAQS;

    const rawLegalPages = Array.isArray(raw?.legalPages)
      ? (raw.legalPages as HostCmsLegalPage[])
      : [];

    const hostLegalPages = rawLegalPages.filter(
      (p) =>
        p.showSection !== false &&
        (p.portal === "host" ||
          p.slug === "host-terms-of-use" ||
          p.slug === "host-compliance-policy")
    );

    if (!hostLegalPages.some((p) => p.slug === "host-terms-of-use")) {
      hostLegalPages.unshift(DEFAULT_HOST_TERMS_PAGE);
    } else {
      let hostUpgraded = false;
      const upgradedRaw = rawLegalPages.map((p) => {
        const en = String(p.content?.en || "");
        if (
          p.slug === "host-terms-of-use" &&
          (!en.includes(GOOGLE_LEGAL_POLICY_VERSION_MARKER) || !en.includes("policy-welcome-box"))
        ) {
          hostUpgraded = true;
          return {
            ...p,
            content: DEFAULT_HOST_TERMS_PAGE.content,
          };
        }
        return p;
      });

      if (hostUpgraded) {
        void persistSharedJsonFile("cms-workspace-v2.json", {
          ...(raw || {}),
          legalPages: upgradedRaw,
        }).catch(() => null);
        const idx = hostLegalPages.findIndex((p) => p.slug === "host-terms-of-use");
        if (idx >= 0) {
          hostLegalPages[idx] = {
            ...hostLegalPages[idx],
            content: DEFAULT_HOST_TERMS_PAGE.content,
          };
        }
      }

      // Put host-terms-of-use first
      hostLegalPages.sort((a, b) => {
        if (a.slug === "host-terms-of-use") return -1;
        if (b.slug === "host-terms-of-use") return 1;
        return 0;
      });
    }

    const rawContactUs =
      globals.contactUs && typeof globals.contactUs === "object"
        ? { ...(globals.contactUs as HostCmsContactUs) }
        : undefined;
    if (
      rawContactUs?.address?.en?.includes("Riyadh (HQ)") ||
      rawContactUs?.address?.ar?.includes("الرياض (المقر الرئيسي)")
    ) {
      rawContactUs.address = {
        en: "4056, Jeddah 22262-7446, Kingdom of Saudi Arabia",
        ar: "4056، جدة 22262-7446، المملكة العربية السعودية",
      };
    }

    return {
      faqs,
      legalPages: hostLegalPages,
      contactUs: rawContactUs,
    };
  } catch {
    return {
      faqs: DEFAULT_HOST_FAQS,
      legalPages: [DEFAULT_HOST_TERMS_PAGE],
    };
  }
}
