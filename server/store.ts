import fs from 'fs';
import path from 'path';
import type {
  CaseStudyItem,
  CmsSettings,
  FAQItem,
  IndustryItem,
  LeadRecord,
  Model3DAsset,
  ProjectRecord,
  QuotationRecord,
  SolutionItem,
} from '../src/types/platform.ts';

export interface AnalyticsEventRecord {
  id: string;
  eventName: string;
  route: string;
  locale: string;
  deviceType: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface NewsletterRecord {
  id: string;
  email: string;
  locale: string;
  createdAt: string;
}

export type UserRoleKey = 'OWNER' | 'ADMIN' | 'SALES' | 'PROJECT' | 'CONTENT' | 'MEDIA' | 'ANALYST';

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: UserRoleKey;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  passwordChangedAt?: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
  ip?: string;
  userAgent?: string;
}

export interface PasswordResetRecord {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
}

export interface AuditLogRecord {
  id: string;
  actorId?: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  ip?: string;
  createdAt: string;
}

export interface LoginAttemptRecord {
  key: string;
  count: number;
  firstAt: string;
  lastAt: string;
}

export interface StoreSchema {
  solutions: SolutionItem[];
  industries: IndustryItem[];
  caseStudies: CaseStudyItem[];
  models: Model3DAsset[];
  faqs: FAQItem[];
  cms: CmsSettings;
  leads: LeadRecord[];
  projects: ProjectRecord[];
  quotations: QuotationRecord[];
  analyticsEvents: AnalyticsEventRecord[];
  newsletter: NewsletterRecord[];
  users: UserRecord[];
  sessions: SessionRecord[];
  passwordResetTokens: PasswordResetRecord[];
  auditLogs: AuditLogRecord[];
  loginAttempts: LoginAttemptRecord[];
  setupTokenHash?: string;
  setupTokenExpiresAt?: string;
  settings: Record<string, unknown>;
}

const DATA_DIR = process.env.STEPINSIDE_DATA_DIR
  ? path.resolve(process.env.STEPINSIDE_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'stepinside-store.json');

const INITIAL_STORE: StoreSchema = {
  cms: {
    announcementVisible: true,
    announcementText: {
      en: 'Alexandria-built 3D & WebAR virtual commerce for retail and real estate across MENA',
      ar: 'تقنيات التجارة الافتراضية والواقع المعزز من الإسكندرية لقطاعات التجزئة والعقارات في الشرق الأوسط',
    },
    heroHeadline: {
      en: 'Turn static catalogs and 2D plans into interactive 3D commerce',
      ar: 'حوّل كتالوجات المنتجات والمخططات الهندسية إلى تجارب ثلاثية الأبعاد تفاعلية',
    },
    heroSubheadline: {
      en: 'StepInside builds browser-native 3D product viewers, true-scale WebAR placements, 2D-to-3D converters, and walkable real estate tours without requiring app downloads.',
      ar: 'تقدم StepInside عارض منتجات ثلاثي الأبعاد عبر المتصفح، ومعاينة بالواقع المعزز بمقياس حقيقي، وتحويل المخططات 2D إلى 3D، وجولات عقارية تفاعلية بدون تطبيقات.',
    },
    contactEmail: 'info@stepinside.me',
    supportEmail: 'technicalsupport@stepinside.me',
    headquarters: {
      en: 'Alexandria, Egypt',
      ar: 'الإسكندرية، مصر',
    },
    linkedinUrl: 'https://eg.linkedin.com/company/stepinsidevcommerce',
  },
  solutions: [
    {
      slug: '3d-product-viewer',
      index: '01',
      title: { en: '3D Product Viewer', ar: 'عارض المنتجات ثلاثي الأبعاد' },
      summary: {
        en: 'Embeddable WebGL product inspection with material finishes, exploded assemblies, and lighting presets.',
        ar: 'عارض WebGL قابل للتضمين في المتاجر الإلكترونية مع تبديل الخامات وتفكيك الأجزاء وضبط الإضاءة.',
      },
      problem: {
        en: 'Static product photos hide craftsmanship, proportions, and surface textures, creating buyer hesitation.',
        ar: 'الصور الثابتة لا تُظهر تفاصيل التصنيع والأبعاد والخامات، مما يزيد تردد المشتري.',
      },
      solution: {
        en: 'Lightweight GLB/glTF rendering in standard mobile and desktop browsers with instant orbit, zoom, and finish swaps.',
        ar: 'عرض ثلاثي الأبعاد خفيف بصيغة GLB/glTF داخل المتصفح مع دوران وتكبير سلس وتغيير الخامات فورياً.',
      },
      howItWorks: [
        { en: 'Upload CAD, photos, or raw 3D mesh', ar: 'رفع ملفات CAD أو الصور أو المجسمات الأولية' },
        { en: 'Optimize geometry with Draco & KTX2 textures', ar: 'ضغط المجسمات وتجهيز الخامات للتحميل السريع' },
        { en: 'Embed viewer snippet into your store SKU page', ar: 'تضمين كود العارض في صفحة المنتج بمتجرك' },
      ],
      platforms: ['WebGL2', 'Shopify', 'Salla', 'WooCommerce', 'Custom React / Angular'],
      integrations: ['REST API', 'JavaScript Embed', 'Salla App Integration'],
      useCases: [
        { en: 'Furniture & seating upholstery previews', ar: 'معاينة الأثاث وتبديل ألوان الأقمشة والأخشاب' },
        { en: 'Consumer hardware & electronics inspection', ar: 'فحص الأجهزة والمكونات الهندسية من كل الزوايا' },
      ],
      imageUrl: '/src/assets/images/hero_virtual_showroom_1797070562361.webp',
      demoModelId: 'armchair',
      verificationNote: {
        en: 'Verified core StepInside capability; live procedural demonstration active.',
        ar: 'خدمة أساسية موثقة لدى StepInside مع عرض تفاعلي مباشر.',
      },
    },
    {
      slug: 'ar-ecommerce',
      index: '02',
      title: { en: 'AR for E-Commerce', ar: 'الواقع المعزز للتجارة الإلكترونية' },
      summary: {
        en: 'True-to-scale mobile AR placement allowing shoppers to preview items inside their own rooms before buying.',
        ar: 'معاينة المنتجات بمقياس حقيقي داخل غرفة العميل مباشرة عبر متصفح الهاتف بدون تحميل تطبيق.',
      },
      problem: {
        en: 'Online furniture and decor shoppers struggle to judge physical scale and room fit from 2D listings.',
        ar: 'يصعب على المتسوقين عبر الإنترنت تقدير الحجم الفعلي وتناسق القطع مع المساحة المنزلية.',
      },
      solution: {
        en: 'Progressive AR handoff supporting WebXR, Android Scene Viewer, and Apple Quick Look with full 3D fallback.',
        ar: 'تكامل ذكي يدعم WebXR و Android Scene Viewer و Apple Quick Look مع بديل ثلاثي الأبعاد كامل.',
      },
      howItWorks: [
        { en: 'Calibrate real-world metric dimensions (meters)', ar: 'ضبط الأبعاد المترية الحقيقية للمنتج' },
        { en: 'Detect device AR support automatically', ar: 'اكتشاف قدرات الواقع المعزز في جهاز العميل تلقائياً' },
        { en: 'Launch camera placement or desktop 3D fallback', ar: 'تشغيل المعاينة بالكاميرا أو العارض التفاعلي' },
      ],
      platforms: ['iOS Quick Look (USDZ)', 'Android Scene Viewer (GLB)', 'WebXR', 'Salla Plugin'],
      integrations: ['Salla App Store', 'Webhooks', 'CDN Asset Delivery'],
      useCases: [
        { en: 'Living room seating & tables in Cairo homes', ar: 'تجربة الكراسي والطاولات داخل المنزل قبل الشراء' },
        { en: 'Retail showroom QR code product tags', ar: 'رموز QR داخل المعارض لطلب المقاسات والألوان' },
      ],
      imageUrl: '/src/assets/images/solution_ar_ecommerce_1797070562890.webp',
      demoModelId: 'armchair',
      verificationNote: {
        en: 'Verified offering including MENA Salla e-commerce app integration.',
        ar: 'خدمة موثقة تتضمن تكامل منصة سلة للتجارة الإلكترونية.',
      },
    },
    {
      slug: 'ar-marketing',
      index: '03',
      title: { en: 'AR Marketing & Virtual Showrooms', ar: 'التسويق بالواقع المعزز وصالات العرض الافتراضية' },
      summary: {
        en: 'Interactive virtual stores, brand campaign activations, and spatial engagement analytics.',
        ar: 'صالات عرض افتراضية وتجارب تسويقية تفاعلية مع تتبع تفاعل الزوار.',
      },
      problem: {
        en: 'Traditional digital ad banners and flat landing pages struggle to hold shopper attention.',
        ar: 'تعاني الإعلانات الرقمية التقليدية من انخفاض التفاعل مقارنة بالتجارب المكانية.',
      },
      solution: {
        en: 'Shareable 3D showroom links and WebAR brand campaigns with interaction telemetry and lead capture.',
        ar: 'روابط صالات عرض ثلاثية الأبعاد وحملات WebAR قابلة للمشاركة مع قياس التفاعل.',
      },
      howItWorks: [
        { en: 'Design branded 3D pavilion or packaging trigger', ar: 'تصميم جناح عرض ثلاثي الأبعاد أو تجربة تغليف' },
        { en: 'Publish shareable campaign URL & QR code', ar: 'نشر رابط الحملة ورمز الاستجابة السريعة' },
        { en: 'Track rotation, dwell, and CTA clicks in Admin', ar: 'متابعة التفاعل والنقرات في لوحة التحكم' },
      ],
      platforms: ['Mobile Web', 'Desktop WebGL', 'QR Activations'],
      integrations: ['UTM Campaign Tracking', 'First-Party Event API', 'CRM Lead Routing'],
      useCases: [
        { en: 'Pop-up retail kiosks & seasonal launches', ar: 'منصات إطلاق المنتجات الموسمية والمعارض الرقمية' },
        { en: 'Interactive AR packaging & print campaigns', ar: 'تغليف منتجات تفاعلي وبطاقات أعمال معززة' },
      ],
      imageUrl: '/src/assets/images/hero_virtual_showroom_1797070562361.webp',
      demoModelId: 'kiosk',
      verificationNote: {
        en: 'Verified StepInside virtual store & engagement heatmap concept.',
        ar: 'مفهوم موثق للمتاجر الافتراضية وتحليلات التفاعل لدى StepInside.',
      },
    },
    {
      slug: '2d-to-3d-converter',
      index: '04',
      title: { en: '2D to 3D Converter', ar: 'محول الصور والمخططات من 2D إلى 3D' },
      summary: {
        en: 'Transform standard 2D product photography and architectural drawings into optimized 3D assets.',
        ar: 'تحويل صور المنتجات والرسومات ثنائية الأبعاد إلى مجسمات ثلاثية الأبعاد جاهزة للويب.',
      },
      problem: {
        en: 'Manual 3D modeling for large SKUs or rapid real estate releases slows launch schedules.',
        ar: 'النمذجة اليدوية لمئات المنتجات أو المخططات تبطئ إطلاق الحملات العقارية والتجارية.',
      },
      solution: {
        en: 'Guided 2D-to-3D pipeline combining AI/parametric extrusion, texture mapping, and glTF export.',
        ar: 'مسار عمل يجمع بين الرفع ثنائي الأبعاد وتوليد البنية ثلاثية الأبعاد وتصدير glTF.',
      },
      howItWorks: [
        { en: 'Upload 2D floor plan or product reference images', ar: 'رفع مخطط 2D أو صور المنتج المرجعية' },
        { en: 'Configure extrusion height, materials, and lighting', ar: 'ضبط الارتفاع والخامات والإضاءة' },
        { en: 'Inspect live 3D output and export model spec', ar: 'معاينة النتيجة ثلاثية الأبعاد وتصدير المواصفات' },
      ],
      platforms: ['Browser Studio', 'glTF / GLB Output', 'Salla Merchant Sync'],
      integrations: ['Object Storage Pipeline', 'Draco Compression Worker'],
      useCases: [
        { en: 'Rapid merchant catalog onboarding', ar: 'تحويل كتالوجات التجار بسرعة إلى 3D' },
        { en: 'Architectural layout extrusion previews', ar: 'رفع المخططات الهندسية وتحويلها لمجسم تفاعلي' },
      ],
      imageUrl: '/src/assets/images/solution_2d_to_3d_1797070566493.webp',
      demoModelId: 'floorplan',
      verificationNote: {
        en: 'Browser extrusion workbench demonstrates workflow; full neural photogrammetry requires GPU worker activation.',
        ar: 'ورشة العمل توضح آلية التحويل التفاعلي، ويتطلب التحويل السحابي بالذكاء الاصطناعي تفعيل خادم المعالجة.',
      },
    },
    {
      slug: 'interactive-real-estate',
      index: '05',
      title: { en: 'Interactive Real Estate', ar: 'العقارات التفاعلية والجولات الافتراضية' },
      summary: {
        en: 'Walkable 3D property presentations, exterior dioramas, and unit exploration for developers and brokers.',
        ar: 'جولات عقارية ثلاثية الأبعاد واستعراض الوحدات والواجهات للمطورين العقاريين.',
      },
      problem: {
        en: 'Off-plan buyers in Egypt and abroad cannot easily evaluate sunlight, layout flow, or finishes from PDFs.',
        ar: 'يواجه المشترون صعوبة في تصور الإضاءة وتوزيع الغرف للوحدات قيد الإنشاء من ملفات PDF.',
      },
      solution: {
        en: 'Interactive 3D architectural models with lighting modes (Daylight, Golden Hour, Evening) and shareable tour links.',
        ar: 'مجسمات معمارية تفاعلية مع محاكاة الإضاءة النهارية والمسائية وروابط مشاركة فورية.',
      },
      howItWorks: [
        { en: 'Ingest architectural CAD or floor layouts', ar: 'استيراد الرسومات المعمارية للمشروع' },
        { en: 'Stage exteriors, glazing, and courtyard lighting', ar: 'تجهيز الواجهات والزجاج والإضاءة الطبيعية' },
        { en: 'Share interactive property link with buyers', ar: 'مشاركة رابط الجولة التفاعلية مع العملاء' },
      ],
      platforms: ['WebGL2', 'Sales Gallery Tablets', 'Shareable Browser Links'],
      integrations: ['CRM Lead Capture', 'Unit Availability Feeds'],
      useCases: [
        { en: 'North Coast & Red Sea coastal developments', ar: 'مشروعات الساحل الشمالي والبحر الأحمر' },
        { en: 'New Cairo & New Capital residential launches', ar: 'إطلاقات الوحدات السكنية في القاهرة الجديدة والعاصمة' },
      ],
      imageUrl: '/src/assets/images/solution_real_estate_1797070565130.webp',
      demoModelId: 'villa',
      verificationNote: {
        en: 'Verified real estate & shareable tour focus (`stepinside.me` / `getstepinside.com`).',
        ar: 'حل موثق للجولات العقارية التفاعلية وروابط المعاينة.',
      },
    },
    {
      slug: 'floor-plan-visualization',
      index: '06',
      title: { en: 'Floor Plan Visualization', ar: 'تصور المخططات المعمارية ثلاثي الأبعاد' },
      summary: {
        en: 'Convert 2D CAD blueprints into staged 3D rooms with top-down plan and isometric walkthrough controls.',
        ar: 'تحويل المخططات المعمارية ثنائية الأبعاد إلى غرف مؤثثة بتبديل فوري بين المنظور العلوي والمجسم.',
      },
      problem: {
        en: '2D architectural symbols and wall dimensions are difficult for non-technical homebuyers to interpret.',
        ar: 'يصعب على غير المتخصصين قراءة الرموز الهندسية وتقدير المساحات في الرسومات ثنائية الأبعاد.',
      },
      solution: {
        en: 'Instant 2D-to-3D wall extrusion, toggleable virtual furniture staging, and room-by-room inspection.',
        ar: 'بثق فوري للجدران في البعد الثالث مع إمكانية تشغيل وإخفاء التأثيث الافتراضي.',
      },
      howItWorks: [
        { en: 'Select or upload 2D floor plan layout', ar: 'اختيار أو رفع مخطط الطابق ثنائي الأبعاد' },
        { en: 'Adjust wall elevation and interior staging', ar: 'تعديل ارتفاع الجدران وتوزيع الأثاث' },
        { en: 'Switch seamlessly between 2D Plan and 3D Orbit', ar: 'التبديل السلس بين المخطط 2D والمنظور 3D' },
      ],
      platforms: ['Desktop & Tablet WebGL', 'Developer Sales Portals'],
      integrations: ['Project Approval Workflow', 'glTF Specification Export'],
      useCases: [
        { en: '2-bedroom & 3-bedroom apartment sales approvals', ar: 'عروض مبيعات الشقق السكنية والوحدات الإدارية' },
        { en: 'Interior design client sign-off sessions', ar: 'جلسات اعتماد التصميم الداخلي مع العملاء' },
      ],
      imageUrl: '/src/assets/images/solution_2d_to_3d_1797070566493.webp',
      demoModelId: 'floorplan',
      verificationNote: {
        en: 'Live interactive 3D floor-plan studio included in platform.',
        ar: 'استوديو المخططات ثلاثي الأبعاد متاح للتجربة المباشرة داخل المنصة.',
      },
    },
  ],
  industries: [
    {
      slug: 'furniture-homeware',
      name: { en: 'Furniture & Homeware', ar: 'الأثاث والمفروشات' },
      focus: {
        en: 'True-scale AR placement and multi-fabric 3D configurators for sofas, chairs, and lighting.',
        ar: 'معاينة الأثاث بمقياس حقيقي وتبديل الأقمشة والأخشاب ثلاثي الأبعاد.',
      },
      deliverables: [
        { en: 'WebGL 3D product viewer', ar: 'عارض منتجات ثلاثي الأبعاد' },
        { en: 'Mobile AR room preview', ar: 'معاينة AR داخل الغرفة' },
      ],
      recommendedModel: 'armchair',
    },
    {
      slug: 'real-estate',
      name: { en: 'Real Estate Developments', ar: 'التطوير العقاري' },
      focus: {
        en: 'Interactive villa exteriors, off-plan unit explorers, and daylight simulation for regional and diaspora buyers.',
        ar: 'استعراض الفيلات والوحدات قيد الإنشاء ومحاكاة الإضاءة للمشترين محلياً ودولياً.',
      },
      deliverables: [
        { en: '3D property diorama', ar: 'مجسم عقاري تفاعلي' },
        { en: '2D-to-3D staged floor plan', ar: 'مخطط طوابق ثلاثي الأبعاد' },
      ],
      recommendedModel: 'villa',
    },
    {
      slug: 'ecommerce-retail',
      name: { en: 'E-Commerce & Retail (MENA)', ar: 'التجارة الإلكترونية والتجزئة' },
      focus: {
        en: 'Turnkey 3D/AR embeds and 2D-to-3D catalog conversion for Salla, Shopify, and custom storefronts.',
        ar: 'دمج عارض 3D والواقع المعزز لمتاجر سلة وشوبيفاي والمنصات المخصصة.',
      },
      deliverables: [
        { en: 'Storefront embed widget', ar: 'أداة تضمين للمتجر' },
        { en: 'Draco-compressed GLB library', ar: 'مكتبة مجسمات مضغوطة' },
      ],
      recommendedModel: 'kiosk',
    },
    {
      slug: 'interior-architecture',
      name: { en: 'Interior Design & Architecture', ar: 'التصميم الداخلي والعمارة' },
      focus: {
        en: 'Convert CAD layouts into walkable, staged 3D concepts for faster client sign-offs.',
        ar: 'تحويل المخططات الهندسية إلى تصورات ثلاثية الأبعاد مؤثثة لاعتماد العملاء.',
      },
      deliverables: [
        { en: 'Interactive blueprint extrusion', ar: 'رفع المخططات إلى 3D' },
        { en: 'Material & lighting presets', ar: 'إعدادات الخامات والإضاءة' },
      ],
      recommendedModel: 'floorplan',
    },
  ],
  caseStudies: [
    {
      id: 'demo-furniture-ar',
      slug: 'sample-cairo-living-armchair',
      title: {
        en: 'Sample Demo: Cairo Living Boucle Armchair (3D + WebAR)',
        ar: 'نموذج عرض: كرسي صالة بتقنية 3D والواقع المعزز',
      },
      industry: { en: 'Furniture & E-Commerce', ar: 'الأثاث والتجارة الإلكترونية' },
      isSampleDemo: true,
      status: 'PUBLISHED',
      challenge: {
        en: 'Demonstrate multi-finish PBR material switching (walnut, brushed brass, matte slate) and scale-aware AR readiness without native apps.',
        ar: 'استعراض تبديل الخامات الواقعية والاستعداد للمعاينة بالواقع المعزز عبر المتصفح.',
      },
      solution: {
        en: 'Procedural multi-part Three.js PBR assembly with studio RoomEnvironment reflections, exploded part inspection, and progressive AR detector.',
        ar: 'نموذج Three.js متعدد الأجزاء مع انعكاسات استوديو وتفكيك للأجزاء وكاشف قدرات AR.',
      },
      technologies: ['Three.js WebGL2', 'PBR Materials', 'WebAR Fallback', 'OrbitControls'],
      outcomeNote: {
        en: 'Sample demonstration model — client conversion metrics are intentionally omitted until verified production deployment.',
        ar: 'نموذج عرض تقني — لم تُنشر أرقام عملاء غير موثقة التزاماً بدقة البيانات.',
      },
      imageUrl: '/src/assets/images/solution_ar_ecommerce_1797070562890.webp',
      modelId: 'armchair',
    },
    {
      id: 'demo-coastal-villa',
      slug: 'sample-north-coast-villa',
      title: {
        en: 'Sample Demo: Mediterranean Coastal Villa Interactive Tour',
        ar: 'نموذج عرض: فيلا ساحلية تفاعلية للتطوير العقاري',
      },
      industry: { en: 'Real Estate & Architecture', ar: 'العقارات والعمارة' },
      isSampleDemo: true,
      status: 'PUBLISHED',
      challenge: {
        en: 'Allow off-plan property buyers to inspect architectural massing, courtyard pool integration, and daylight vs. evening atmosphere.',
        ar: 'تمكين المشترين من معاينة الكتلة المعمارية والمسبح وإضاءة النهار والمساء عن بُعد.',
      },
      solution: {
        en: 'Interactive 3D architectural diorama with damped camera presets, reflective glazing, and lighting rig switching.',
        ar: 'مجسم معماري تفاعلي مع أوضاع كاميرا سلسة وتبديل الإضاءة.',
      },
      technologies: ['Three.js', 'Shadow Mapping', 'Camera Damping', 'Lighting Rigs'],
      outcomeNote: {
        en: 'Sample demonstration model — built to showcase StepInside Interactive Real Estate capabilities.',
        ar: 'نموذج عرض تقني يوضح قدرات العقارات التفاعلية.',
      },
      imageUrl: '/src/assets/images/solution_real_estate_1797070565130.webp',
      modelId: 'villa',
    },
    {
      id: 'demo-floorplan-2br',
      slug: 'sample-2br-floor-plan-extrusion',
      title: {
        en: 'Sample Demo: New Cairo 2-Bedroom 2D-to-3D Floor Plan',
        ar: 'نموذج عرض: تحويل مخطط شقة غرفتين من 2D إلى 3D',
      },
      industry: { en: 'Floor Plan Visualization', ar: 'تصور المخططات الهندسية' },
      isSampleDemo: true,
      status: 'PUBLISHED',
      challenge: {
        en: 'Bridge flat 2D architectural drawings and intuitive spatial comprehension for residential sales teams.',
        ar: 'سد الفجوة بين المخططات المسطحة وفهم المساحات لدى مشتري العقارات.',
      },
      solution: {
        en: 'Real-time wall height extrusion, toggleable virtual staging, and instant 2D-plan-to-3D-isometric camera switching.',
        ar: 'بثق فوري للجدران والتحكم بالتأثيث الافتراضي والتبديل بين المخطط 2D والمنظور 3D.',
      },
      technologies: ['2D-to-3D Extrusion', 'Virtual Staging', 'glTF Spec Export'],
      outcomeNote: {
        en: 'Interactive workbench live inside the 3D Studio tab.',
        ar: 'متاح للتجربة التفاعلية المباشرة في قسم استوديو 3D.',
      },
      imageUrl: '/src/assets/images/solution_2d_to_3d_1797070566493.webp',
      modelId: 'floorplan',
    },
  ],
  models: [
    {
      id: 'mdl-armchair-01',
      name: 'Cairo Lounge Boucle Armchair',
      slug: 'cairo-lounge-armchair',
      category: 'Furniture / AR E-Commerce',
      modelType: 'armchair',
      format: 'GLB',
      fileSizeKb: 1420,
      polyCount: 18400,
      compressionStatus: 'DRACO_OPTIMIZED',
      version: '1.2.0',
      status: 'PUBLISHED',
      updatedAt: '2026-12-10T10:00:00Z',
    },
    {
      id: 'mdl-villa-02',
      name: 'Mediterranean Coastal Villa Diorama',
      slug: 'coastal-villa-diorama',
      category: 'Interactive Real Estate',
      modelType: 'villa',
      format: 'GLB',
      fileSizeKb: 3860,
      polyCount: 46200,
      compressionStatus: 'KTX2_READY',
      version: '1.0.4',
      status: 'PUBLISHED',
      updatedAt: '2026-12-11T14:30:00Z',
    },
    {
      id: 'mdl-floorplan-03',
      name: 'New Cairo 2BR Staged Floor Plan',
      slug: 'new-cairo-2br-floorplan',
      category: 'Floor Plan Visualization',
      modelType: 'floorplan',
      format: 'glTF',
      fileSizeKb: 980,
      polyCount: 12600,
      compressionStatus: 'DRACO_OPTIMIZED',
      version: '2.0.1',
      status: 'PUBLISHED',
      updatedAt: '2026-12-12T08:15:00Z',
    },
    {
      id: 'mdl-kiosk-04',
      name: 'Virtual Retail Showcase Kiosk',
      slug: 'virtual-retail-kiosk',
      category: 'AR Marketing',
      modelType: 'kiosk',
      format: 'USDZ',
      fileSizeKb: 1750,
      polyCount: 21500,
      compressionStatus: 'DRACO_OPTIMIZED',
      version: '1.1.0',
      status: 'REVIEW',
      updatedAt: '2026-12-09T16:45:00Z',
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: {
        en: 'Do customers need to download an app or own a VR headset?',
        ar: 'هل يحتاج العملاء إلى تحميل تطبيق أو استخدام نظارة واقع افتراضي؟',
      },
      answer: {
        en: 'No. StepInside experiences run directly inside standard desktop and mobile web browsers using WebGL2, with progressive WebAR, Android Scene Viewer, or iOS Quick Look where supported.',
        ar: 'لا. تعمل تجارب StepInside مباشرة عبر متصفح الويب على الهواتف وأجهزة الكمبيوتر باستخدام WebGL2، مع دعم الواقع المعزز عبر المتصفح عند توافره في الجهاز.',
      },
    },
    {
      id: 'faq-2',
      question: {
        en: 'Which e-commerce platforms does StepInside integrate with?',
        ar: 'ما هي منصات التجارة الإلكترونية التي يتكامل معها StepInside؟',
      },
      answer: {
        en: 'StepInside currently provides embeddable WebGL snippets and REST API guidance for Shopify, WooCommerce, Salla, and custom React or Angular storefronts. Full vendor OAuth, webhook, and catalog synchronization are not included yet.',
        ar: 'توفر StepInside حالياً أكواد تضمين WebGL وإرشادات استخدام REST API مع Shopify وWooCommerce وسلة والمتاجر المخصصة. لا تتضمن المنصة بعد تكاملاً كاملاً لتسجيل الدخول لدى مزودي الخدمة أو Webhooks أو مزامنة الكتالوج.',
      },
    },
    {
      id: 'faq-3',
      question: {
        en: 'What happens if a visitor opens an AR link on a desktop or unsupported browser?',
        ar: 'ماذا يحدث إذا فتح الزائر رابط الواقع المعزز على جهاز لا يدعم AR؟',
      },
      answer: {
        en: 'Our viewer automatically inspects device capabilities and transparently falls back to the full interactive 3D inspector with rotation, zoom, exploded view, and material finishes.',
        ar: 'يفحص العارض قدرات الجهاز تلقائياً ويعرض رسالة واضحة مع إتاحة المعاينة التفاعلية الكاملة ثلاثية الأبعاد كبديل سلس.',
      },
    },
    {
      id: 'faq-4',
      question: {
        en: 'Can architectural 2D floor plans be converted into staged 3D models?',
        ar: 'هل يمكن تحويل المخططات الهندسية ثنائية الأبعاد إلى نماذج ثلاثية الأبعاد مؤثثة؟',
      },
      answer: {
        en: 'Yes. You can test the interactive extrusion workflow directly in our 3D Studio page, and our production pipeline supports custom architectural CAD/floor-plan staging.',
        ar: 'نعم. يمكنك تجربة مسار التحويل مباشرة في صفحة استوديو 3D، كما يدعم فريقنا تحويل مخططات CAD إلى جولات عقارية مؤثثة.',
      },
    },
  ],
  leads: [
    {
      id: 'lead-seed-1',
      name: 'Karim El-Masry',
      email: 'karim@sample-developments.example',
      phone: '+20 100 000 0001',
      company: 'Alexandria Coastal Estates (Sample Record)',
      country: 'Egypt',
      industry: 'Real Estate',
      inquiryType: 'Real estate project inquiry',
      serviceOfInterest: 'Interactive Real Estate',
      budgetRange: 'EGP 150,000 - 300,000',
      timeline: 'Q1 2027',
      projectDescription: 'Interactive 3D coastal villa cluster + 2BR floor plan walkthrough for sales center.',
      source: 'Website Demo Request',
      status: 'QUALIFIED',
      score: 84,
      assignedTo: 'Hossam Sami',
      followUpDate: '2026-12-18',
      notes: ['Sample CRM seed record to demonstrate pipeline operations.'],
      createdAt: '2026-12-10T09:20:00Z',
    },
    {
      id: 'lead-seed-2',
      name: 'Noura Al-Qahtani',
      email: 'noura@sample-homeware.example',
      phone: '+966 50 000 0002',
      company: 'Riyadh Home Atelier (Sample Record)',
      country: 'Saudi Arabia',
      industry: 'Furniture',
      inquiryType: 'AR project inquiry',
      serviceOfInterest: 'AR for E-Commerce',
      budgetRange: 'USD 8,000 - 15,000',
      timeline: 'Immediate (30 days)',
      projectDescription: '35 seating SKUs to convert to GLB/USDZ for Salla storefront AR placement.',
      source: 'Salla App Store',
      status: 'PROPOSAL',
      score: 91,
      assignedTo: 'Sales Team',
      followUpDate: '2026-12-15',
      notes: ['Requested Salla catalog sync quote for 35 SKUs.'],
      createdAt: '2026-12-11T11:45:00Z',
    },
  ],
  projects: [
    {
      id: 'proj-seed-1',
      title: 'Coastal Residences Phase 1 — Interactive 3D Tour (Sample)',
      client: 'Alexandria Coastal Estates (Sample)',
      type: 'Interactive Real Estate',
      scope: 'Exterior architectural massing + 3 unit floor plans with daylight/evening presets',
      status: 'MODELING',
      assignee: '3D Production Lead',
      deadline: '2027-01-20',
      milestones: [
        { id: 'ms-1', title: 'CAD & Floor Plan Ingestion', dueDate: '2026-12-15', completed: true },
        { id: 'ms-2', title: 'PBR Lighting & Exterior Shell', dueDate: '2026-12-28', completed: false },
        { id: 'ms-3', title: 'Client Staging Review', dueDate: '2027-01-10', completed: false },
      ],
    },
    {
      id: 'proj-seed-2',
      title: 'Salla Seating Collection AR Rollout (Sample)',
      client: 'Riyadh Home Atelier (Sample)',
      type: 'AR for E-Commerce',
      scope: '35 furniture SKUs compressed with Draco + USDZ Quick Look',
      status: 'STAGING',
      assignee: 'WebXR Engineer',
      deadline: '2026-12-30',
      milestones: [
        { id: 'ms-4', title: '2D Photo Reference Audit', dueDate: '2026-12-05', completed: true },
        { id: 'ms-5', title: 'GLB + USDZ Optimization', dueDate: '2026-12-14', completed: true },
        { id: 'ms-6', title: 'Salla Theme Embed QA', dueDate: '2026-12-26', completed: false },
      ],
    },
  ],
  quotations: [
    {
      id: 'quote-seed-1',
      code: 'SI-2026-104',
      clientName: 'Noura Al-Qahtani',
      company: 'Riyadh Home Atelier (Sample)',
      currency: 'USD',
      status: 'SENT',
      validUntil: '2027-01-15',
      items: [
        { description: '3D Product Modeling & PBR Texturing (35 SKUs)', quantity: 35, unitPrice: 180 },
        { description: 'Salla WebAR & Quick Look Integration Setup', quantity: 1, unitPrice: 1400 },
      ],
      createdAt: '2026-12-11T15:00:00Z',
    },
  ],
  analyticsEvents: [],
  newsletter: [],
  users: [],
  sessions: [],
  passwordResetTokens: [],
  auditLogs: [],
  loginAttempts: [],
  settings: {},
};

function ensureStore(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(INITIAL_STORE, null, 2), 'utf-8');
    return structuredClone(INITIAL_STORE);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    // Forward-compatible read: collections added after a store file was written
    // start empty instead of crashing the process on an undefined array.
    return {
      ...structuredClone(INITIAL_STORE),
      ...parsed,
      users: parsed.users ?? [],
      sessions: parsed.sessions ?? [],
      passwordResetTokens: parsed.passwordResetTokens ?? [],
      auditLogs: parsed.auditLogs ?? [],
      loginAttempts: parsed.loginAttempts ?? [],
      settings: parsed.settings ?? {},
    };
  } catch (error) {
    // Never overwrite an unreadable store with demo data: that can destroy real
    // leads, projects, quotations, and analytics during a transient failure.
    throw new Error(
      `Unable to read the application store at "${STORE_PATH}". The file was preserved; restore it from a valid backup before retrying.`,
      { cause: error }
    );
  }
}

export function readStore(): StoreSchema {
  return ensureStore();
}

export function writeStore(data: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}
