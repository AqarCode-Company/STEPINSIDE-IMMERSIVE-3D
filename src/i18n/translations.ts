import type { Locale } from '../types/platform';

export const UI_COPY: Record<
  Locale,
  {
    brand: string;
    nav: {
      home: string;
      solutions: string;
      studio: string;
      catalog: string;
      pricing: string;
      integrations: string;
      industries: string;
      caseStudies: string;
      about: string;
      contact: string;
      legal: string;
      admin: string;
      requestDemo: string;
    };
    hero: {
      eyebrow: string;
      primaryCta: string;
      secondaryCta: string;
      verifiedLocation: string;
      viewerLabel: string;
    };
    sections: {
      solutionsTitle: string;
      solutionsSubtitle: string;
      studioTitle: string;
      studioSubtitle: string;
      industriesTitle: string;
      industriesSubtitle: string;
      caseStudiesTitle: string;
      caseStudiesSubtitle: string;
      sampleNotice: string;
      storyTitle: string;
      storySubtitle: string;
      sharkTankTitle: string;
      sharkTankBody: string;
      faqTitle: string;
      contactTitle: string;
      contactSubtitle: string;
      newsletterTitle: string;
      newsletterPlaceholder: string;
      subscribe: string;
    };
    viewer: {
      armchair: string;
      villa: string;
      floorplan: string;
      kiosk: string;
      explode: string;
      finish: string;
      lighting: string;
      resetCamera: string;
      fullscreen: string;
      launchAr: string;
      hideControls: string;
      showControls: string;
      daylight: string;
      warm: string;
      evening: string;
      arTitle: string;
      arNotSupported: string;
      arSupported: string;
      arIosNote: string;
      arAndroidNote: string;
      arFallbackNote: string;
    };
    studio2d3d: {
      title: string;
      subtitle: string;
      uploadLabel: string;
      presetApartment: string;
      presetRetail: string;
      presetStudio: string;
      wallHeight: string;
      stagingToggle: string;
      topView: string;
      orbitView: string;
      exportSpec: string;
      converting: string;
    };
    form: {
      name: string;
      email: string;
      phone: string;
      company: string;
      country: string;
      industry: string;
      inquiryType: string;
      service: string;
      budget: string;
      timeline: string;
      description: string;
      attachment: string;
      consent: string;
      submit: string;
      submitting: string;
      successTitle: string;
      successBody: string;
    };
    global: {
      searchPlaceholder: string;
      searchTrigger: string;
      noResults: string;
      cookieText: string;
      cookieAccept: string;
      cookieDecline: string;
      backToTop: string;
      themeLight: string;
      themeDark: string;
      themeSystem: string;
      notFoundTitle: string;
      notFoundBody: string;
      goHome: string;
      close: string;
      cancel: string;
      confirm: string;
    };
  }
> = {
  en: {
    brand: 'StepInside',
    nav: {
      home: 'Home',
      solutions: 'Solutions',
      studio: '3D Studio',
      catalog: 'Catalog',
      pricing: 'Pricing',
      integrations: 'Integrations',
      industries: 'Industries',
      caseStudies: 'Demonstrations',
      about: 'About',
      contact: 'Contact',
      legal: 'Privacy & Terms',
      admin: 'Admin',
      requestDemo: 'Request Demo',
    },
    hero: {
      eyebrow: 'Alexandria, Egypt · Virtual Commerce & Spatial Technology',
      primaryCta: 'Request a Demo',
      secondaryCta: 'Open 3D Studio',
      verifiedLocation: 'Founded 2021 · TIEC StartIT & Cinematech Graduate',
      viewerLabel: 'Interactive 3D Showroom',
    },
    sections: {
      solutionsTitle: 'Core Virtual Commerce Capabilities',
      solutionsSubtitle:
        'Browser-native 3D visualization, WebAR product placement, and architectural space conversion engineered for retail and real estate across Egypt and MENA.',
      studioTitle: '2D-to-3D & Floor Plan Studio',
      studioSubtitle:
        'Upload a 2D floor plan or product silhouette, adjust spatial extrusion and furniture staging, and inspect the generated 3D structure directly in WebGL.',
      industriesTitle: 'Industries & Applications',
      industriesSubtitle:
        'Structured workflows tailored to furniture retail, e-commerce catalogs, residential developments, and interior architecture.',
      caseStudiesTitle: 'Interactive Demonstrations',
      caseStudiesSubtitle:
        'Live technical demonstrations illustrating StepInside workflows. Client portfolio deployments are published only with written partner approval.',
      sampleNotice: 'Interactive Sample Demonstration — Not a published third-party client claim',
      storyTitle: 'Built in Alexandria for Regional & Global Commerce',
      storySubtitle:
        'Founded by Hossam Sami in 2021, StepInside transforms static e-commerce grids and 2D property plans into interactive spatial experiences accessible from any standard browser.',
      sharkTankTitle: 'Shark Tank Egypt — Season 1, Episode 1',
      sharkTankBody:
        'StepInside pitched on the premiere episode of Shark Tank Egypt (seeking EGP 3,000,000 for 20% equity). While no deal was signed on air, the scrutiny sharpened our focus on measurable merchant integrations like Salla, transparent pricing, and browser-first 3D execution.',
      faqTitle: 'Technical & Integration Questions',
      contactTitle: 'Start a 3D or AR Project',
      contactSubtitle:
        'Share your catalog scope, property floor plans, or e-commerce platform requirements. Submissions route directly into the StepInside CRM pipeline.',
      newsletterTitle: 'Product & Spatial Tech Updates',
      newsletterPlaceholder: 'Work email address',
      subscribe: 'Subscribe',
    },
    viewer: {
      armchair: 'Boucle Armchair',
      villa: 'Coastal Villa',
      floorplan: '2BR Floor Plan',
      kiosk: 'Retail Display',
      explode: 'Explode',
      finish: 'Finish',
      lighting: 'Lighting',
      resetCamera: 'Reset View',
      fullscreen: 'Fullscreen',
      launchAr: 'View in AR',
      hideControls: 'Hide Controls',
      showControls: 'Show Controls',
      daylight: 'Daylight',
      warm: 'Gallery',
      evening: 'Evening',
      arTitle: 'Augmented Reality Capability Check',
      arNotSupported: 'WebXR immersive placement is not exposed by this desktop or browser context.',
      arSupported: 'WebXR immersive session API detected on this device.',
      arIosNote: 'iOS Safari supports Apple Quick Look (.usdz) for true-scale placement.',
      arAndroidNote: 'Android Chrome supports Google Scene Viewer and WebXR (.glb).',
      arFallbackNote: 'Full interactive 3D rotation, zoom, and finish inspection remain active below.',
    },
    studio2d3d: {
      title: 'Interactive 2D-to-3D Extrusion Workbench',
      subtitle:
        'Test how StepInside converts 2D architectural drawings or catalog templates into live 3D spaces.',
      uploadLabel: 'Upload 2D Plan / Image',
      presetApartment: 'New Cairo 2BR Plan',
      presetRetail: 'Retail Pop-Up Kiosk',
      presetStudio: 'Minimalist Studio Loft',
      wallHeight: 'Wall Height',
      stagingToggle: 'Virtual Staging',
      topView: '2D Plan View',
      orbitView: '3D Isometric',
      exportSpec: 'Export glTF Spec',
      converting: 'Generating 3D geometry...',
    },
    form: {
      name: 'Full Name',
      email: 'Business Email',
      phone: 'Phone / WhatsApp',
      company: 'Company Name',
      country: 'Country',
      industry: 'Industry',
      inquiryType: 'Inquiry Type',
      service: 'Service of Interest',
      budget: 'Estimated Budget (Optional)',
      timeline: 'Target Timeline',
      description: 'Project Description & Goals',
      attachment: 'Attach Floor Plan or Product Brief (Optional)',
      consent: 'I consent to StepInside storing my inquiry details to respond to this request.',
      submit: 'Submit Project Inquiry',
      submitting: 'Submitting...',
      successTitle: 'Inquiry Recorded in StepInside CRM',
      successBody:
        'Your request has been saved with a tracking reference. Our team will follow up at the business email provided.',
    },
    global: {
      searchPlaceholder: 'Search solutions, 3D demos, or industries...',
      searchTrigger: 'Search',
      noResults: 'No matching solutions or demonstrations found.',
      cookieText:
        'We use strictly functional storage for theme/language and optional first-party interaction analytics for 3D experiences.',
      cookieAccept: 'Accept Analytics',
      cookieDecline: 'Essential Only',
      backToTop: 'Back to top',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      notFoundTitle: 'Page Not Found',
      notFoundBody: 'The requested StepInside route could not be located.',
      goHome: 'Return Home',
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
    },
  },
  ar: {
    brand: 'StepInside',
    nav: {
      home: 'الرئيسية',
      solutions: 'الحلول',
      studio: 'استوديو 3D',
      catalog: 'المكتبة 3D',
      pricing: 'الباقات والأسعار',
      integrations: 'التكامل والـ SDK',
      industries: 'القطاعات',
      caseStudies: 'العروض التفاعلية',
      about: 'عن الشركة',
      contact: 'تواصل معنا',
      legal: 'الخصوصية والشروط',
      admin: 'لوحة الإدارة',
      requestDemo: 'اطلب عرضاً',
    },
    hero: {
      eyebrow: 'الإسكندرية، مصر · التجارة الافتراضية والتقنيات المكانية',
      primaryCta: 'اطلب عرضاً توضيحياً',
      secondaryCta: 'افتح استوديو 3D',
      verifiedLocation: 'تأسست 2021 · خريجة TIEC StartIT وحاضنة Cinematech',
      viewerLabel: 'صالة عرض ثلاثية الأبعاد تفاعلية',
    },
    sections: {
      solutionsTitle: 'قدرات التجارة الافتراضية الأساسية',
      solutionsSubtitle:
        'عرض ثلاثي الأبعاد داخل المتصفح، ومعاينة بالواقع المعزز، وتحويل المخططات المعمارية لقطاعات التجزئة والعقارات في مصر والشرق الأوسط.',
      studioTitle: 'استوديو التحويل من 2D إلى 3D والمخططات الهندسية',
      studioSubtitle:
        'ارفع مخططاً ثنائي الأبعاد أو اختر نموذجاً جاهزاً، وعدّل ارتفاع الجدران والتأثيث الافتراضي لمعاينة المجسم ثلاثي الأبعاد مباشرة عبر WebGL.',
      industriesTitle: 'القطاعات والتطبيقات',
      industriesSubtitle:
        'سير عمل مخصص لمتاجر الأثاث، والتجارة الإلكترونية، والتطوير العقاري، والتصميم الداخلي.',
      caseStudiesTitle: 'عروض تقنية تفاعلية',
      caseStudiesSubtitle:
        'نماذج عرض تقنية توضح آليات عمل StepInside. يتم نشر دراسات حالة العملاء فقط بعد الموافقة الرسمية.',
      sampleNotice: 'نموذج عرض تفاعلي — ليس ادعاءً لعميل منشور',
      storyTitle: 'تطوير مصري من الإسكندرية للتجارة الإقليمية والعالمية',
      storySubtitle:
        'تأسست StepInside على يد حسام سامي عام 2021 لتحويل المتاجر التقليدية والمخططات الهندسية إلى تجارب مكانية تفاعلية تعمل من أي متصفح.',
      sharkTankTitle: 'برنامج Shark Tank Egypt — الموسم الأول، الحلقة الأولى',
      sharkTankBody:
        'شاركت StepInside في الحلقة الافتتاحية من Shark Tank Egypt بطلب استثمار قدره 3 ملايين جنيه مقابل 20% من الأسهم. رغم عدم إتمام الصفقة في الحلقة، ساعدت الملاحظات على بلورة تكاملات عملية مثل متجر سلة وبساطة العرض عبر المتصفح.',
      faqTitle: 'الأسئلة التقنية والتكامل',
      contactTitle: 'ابدأ مشروع 3D أو واقع معزز',
      contactSubtitle:
        'شاركنا تفاصيل منتجاتك أو المخططات المعمارية أو منصة التجارة الإلكترونية، ليتم تسجيل طلبك مباشرة في نظام إدارة العملاء.',
      newsletterTitle: 'تحديثات التقنيات المكانية',
      newsletterPlaceholder: 'البريد الإلكتروني للعمل',
      subscribe: 'اشتراك',
    },
    viewer: {
      armchair: 'كرسي تصميم حديث',
      villa: 'فيلا ساحلية',
      floorplan: 'مخطط شقة غرفتين',
      kiosk: 'منصة عرض تجارية',
      explode: 'تفكيك الأجزاء',
      finish: 'الخامة',
      lighting: 'الإضاءة',
      resetCamera: 'إعادة الضبط',
      fullscreen: 'ملء الشاشة',
      launchAr: 'معاينة AR',
      hideControls: 'إخفاء الأدوات',
      showControls: 'إظهار الأدوات',
      daylight: 'ضوء النهار',
      warm: 'معرض دافئ',
      evening: 'مسائي',
      arTitle: 'فحص توافق الواقع المعزز',
      arNotSupported: 'واجهة WebXR غير متاحة في هذا المتصفح أو جهاز سطح المكتب.',
      arSupported: 'تم اكتشاف دعم WebXR على هذا الجهاز.',
      arIosNote: 'يدعم متصفح Safari على iOS تقنية Apple Quick Look (.usdz).',
      arAndroidNote: 'يدعم Android Chrome تقنية Google Scene Viewer و WebXR (.glb).',
      arFallbackNote: 'تظل المعاينة التفاعلية ثلاثية الأبعاد وتبديل الخامات متاحة بالكامل أدناه.',
    },
    studio2d3d: {
      title: 'منصة تحويل المخططات 2D إلى 3D التفاعلية',
      subtitle:
        'جرّب كيف تحول StepInside الرسومات المعمارية ثنائية الأبعاد إلى مساحات ثلاثية الأبعاد تفاعلية.',
      uploadLabel: 'رفع مخطط أو صورة 2D',
      presetApartment: 'مخطط شقة القاهرة الجديدة',
      presetRetail: 'جناح عرض تجاري',
      presetStudio: 'استوديو معماري حديث',
      wallHeight: 'ارتفاع الجدران',
      stagingToggle: 'تأثيث افتراضي',
      topView: 'منظور 2D علوي',
      orbitView: 'منظور 3D مجسم',
      exportSpec: 'تصدير مواصفات glTF',
      converting: 'جاري توليد المجسم ثلاثي الأبعاد...',
    },
    form: {
      name: 'الاسم الكامل',
      email: 'البريد الإلكتروني للعمل',
      phone: 'رقم الهاتف / واتساب',
      company: 'اسم الشركة',
      country: 'الدولة',
      industry: 'القطاع',
      inquiryType: 'نوع الطلب',
      service: 'الخدمة المطلوبة',
      budget: 'الميزانية التقديرية (اختياري)',
      timeline: 'الجدول الزمني المستهدف',
      description: 'وصف المشروع والأهداف',
      attachment: 'إرفاق مخطط أو ملف موجز (اختياري)',
      consent: 'أوافق على حفظ بيانات الاستفسار لدى StepInside للتواصل بشأن هذا الطلب.',
      submit: 'إرسال طلب المشروع',
      submitting: 'جاري الإرسال...',
      successTitle: 'تم تسجيل الطلب في نظام CRM بنجاح',
      successBody: 'تم حفظ طلبك برقم مرجعي، وسيتواصل معك فريقنا عبر البريد الإلكتروني المسجل.',
    },
    global: {
      searchPlaceholder: 'ابحث في الحلول أو العروض ثلاثية الأبعاد أو القطاعات...',
      searchTrigger: 'بحث',
      noResults: 'لا توجد نتائج مطابقة.',
      cookieText:
        'نستخدم التخزين الوظيفي لحفظ اللغة والمظهر، وتحليلات تفاعل اختيارية للنماذج ثلاثية الأبعاد.',
      cookieAccept: 'تفعيل التحليلات',
      cookieDecline: 'الضروري فقط',
      backToTop: 'العودة للأعلى',
      themeLight: 'فاتح',
      themeDark: 'داكن',
      themeSystem: 'النظام',
      notFoundTitle: 'الصفحة غير موجودة',
      notFoundBody: 'تعذر العثور على المسار المطلوب.',
      goHome: 'العودة للرئيسية',
      close: 'إغلاق',
      cancel: 'إلغاء',
      confirm: 'تأكيد',
    },
  },
};
