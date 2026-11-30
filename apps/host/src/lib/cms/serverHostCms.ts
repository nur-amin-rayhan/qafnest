import { hydrateSharedJsonFile } from "@qafnest/shared/serverJsonStore";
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
    en: `<h2>1. Acceptance &amp; Host Eligibility</h2>
<p>These Host Terms of Use govern your access to and use of the QafNest Business / Host Portal (<strong>business.qafnest.com</strong>). By registering a host account or publishing a property listing, you confirm that you are legally authorized to lease the property in the Kingdom of Saudi Arabia and hold all valid permits required by the Saudi Ministry of Tourism and local municipalities.</p>
<h2>2. Listing Accuracy, Availability &amp; Pricing</h2>
<ul>
<li><strong>Truthful Representation:</strong> Photos, amenities, location coordinates, house rules, and capacity limits must accurately reflect the property at all times.</li>
<li><strong>Calendar Integrity:</strong> Hosts must keep availability calendars up to date. Double bookings or stale availability resulting in guest displacement are subject to host-default penalties.</li>
<li><strong>Transparent Pricing:</strong> Nightly rates, cleaning fees, and refundable security deposits must be clearly disclosed prior to booking confirmation.</li>
</ul>
<h2>3. Commissions, Payouts &amp; ZATCA Compliance</h2>
<p>QafNest collects guest payments through licensed Saudi payment gateways (Mada, Visa, Mastercard, Apple Pay, STC Pay, Tabby, Tamara) and settles net host earnings to your verified Saudi IBAN via SAMA SARIE within 24 hours after guest check-in, less applicable platform commission and 15% VAT on service fees in compliance with ZATCA regulations.</p>
<h2>4. Host Cancellations &amp; Guest Relocation</h2>
<p>Once a reservation is confirmed, the Host is obligated to honor the booking. If a Host cancels without verified force majeure or fails to grant access at check-in, QafNest may deduct relocation costs from future payouts and suspend or delist the property.</p>
<h2>5. Safety, Smart Access &amp; Host Protection</h2>
<p>Hosts must maintain operational fire-safety equipment, clean linens, and working access mechanisms (including smart-lock PINs where enabled). Damage claims under the Host Protection Program must be submitted with timestamped photo evidence within 24 hours of check-out and before the next guest arrives.</p>
<h2>6. Data Protection &amp; Governing Law</h2>
<p>Guest personal data shared with Hosts may only be used to fulfill the confirmed stay in compliance with the Saudi Personal Data Protection Law (PDPL). These Terms are governed by the laws of the Kingdom of Saudi Arabia, with disputes subject to the competent courts in Riyadh.</p>`,
    ar: `<h2>١. القبول وأهلية المضيف</h2>
<p>تنظم شروط الاستخدام هذه دخولك واستخدامك لبوابة المضيفين وأعمال قاف نست (<strong>business.qafnest.com</strong>). بتسجيل حساب مضيف أو نشر أي وحدة عقارية، فإنك تقر بأهليتك النظامية لتأجير الوحدة داخل المملكة العربية السعودية وحصولك على التصاريح السارية من وزارة السياحة والجهات البلدية المختصة.</p>
<h2>٢. دقة الإعلان والتوافر والتسعير</h2>
<ul>
<li><strong>التمثيل الصادق:</strong> يجب أن تعكس الصور والمرافق والموقع الجغرافي وقوانين العقار والقدرة الاستيعابية الواقع الفعلي للوحدة بدقة دائمة.</li>
<li><strong>سلامة التقويم:</strong> يلتزم المضيف بتحديث جدول التوافر باستمرار، ويتحمل تبعات الحجوزات المزدوجة أو الإلغاء الناتج عن عدم تحديث التقويم.</li>
<li><strong>وضوح الأسعار:</strong> يجب الإفصاح المسبق عن السعر الليلي وأي رسوم تنظيف أو مبلغ تأمين مسترد قبل تأكيد الحجز.</li>
</ul>
<h2>٣. العمولات والتحويلات المالية والامتثال الضريبي</h2>
<p>تحصّل قاف نست مدفوعات الضيوف عبر بوابات الدفع السعودية المرخصة، وتحوّل صافي مستحقات المضيف إلى حساب الآيبان السعودي الموثق عبر نظام سريع (ساما) خلال 24 ساعة من تسجيل دخول الضيف، بعد خصم عمولة المنصة وضريبة القيمة المضافة (15%) على رسوم الخدمة وفق أنظمة هيئة الزكاة والضريبة والجمارك.</p>
<h2>٤. إلغاء المضيف وإعادة تسكين الضيف</h2>
<p>بمجرد تأكيد الحجز، يصبح المضيف ملزماً بتسليم الوحدة في الموعد المحدد. وفي حال الإلغاء دون قوة قاهرة موثقة أو تعذر تسليم الوحدة، يحق لقاف نست خصم تكلفة إعادة تسكين الضيف من المستحقات المستقبلية أو تعليق الإعلان.</p>
<h2>٥. السلامة والدخول الذكي وبرنامج حماية المضيف</h2>
<p>يلتزم المضيف بتوفير اشتراطات السلامة ونظافة الوحدة وجاهزية وسائل الدخول. ويجب رفع مطالبات الأضرار ضمن برنامج حماية المضيف مرفقة بالصور الموثقة خلال 24 ساعة من المغادرة وقبل دخول الضيف التالي.</p>
<h2>٦. حماية البيانات والقانون الواجب التطبيق</h2>
<p>يُحظر استخدام بيانات الضيوف لأي غرض خارج نطاق تنفيذ الإقامة المؤكدة، وذلك وفق نظام حماية البيانات الشخصية السعودي (PDPL). وتخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص محاكم مدينة الرياض بالنظر في أي نزاع ينشأ عنها.</p>`,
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
      // Put host-terms-of-use first
      hostLegalPages.sort((a, b) => {
        if (a.slug === "host-terms-of-use") return -1;
        if (b.slug === "host-terms-of-use") return 1;
        return 0;
      });
    }

    return {
      faqs,
      legalPages: hostLegalPages,
      contactUs:
        globals.contactUs && typeof globals.contactUs === "object"
          ? (globals.contactUs as HostCmsContactUs)
          : undefined,
    };
  } catch {
    return {
      faqs: DEFAULT_HOST_FAQS,
      legalPages: [DEFAULT_HOST_TERMS_PAGE],
    };
  }
}
