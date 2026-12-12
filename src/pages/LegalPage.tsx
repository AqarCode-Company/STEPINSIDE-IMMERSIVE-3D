import React, { useState } from 'react';
import { FileCheck2, Lock, Shield } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  Accordion,
  Breadcrumb,
  Card,
  DataTable,
  PrimaryButton,
  SecondaryButton,
  SectionHeading,
  SegmentedControl,
  StatusLabel,
} from '../components/ui';

interface StorageRow {
  id: string;
  keyName: string;
  category: string;
  purpose: string;
  retention: string;
}

export const LegalPage: React.FC = () => {
  const { cookieConsent, setCookieConsent, locale, navigate, pushToast, t } = useApp();
  const [sectionView, setSectionView] = useState<'all' | 'privacy' | 'terms'>('all');

  const storageRows: StorageRow[] = [
    {
      id: 'st-lang',
      keyName: 'stepinside-lang',
      category: locale === 'ar' ? 'تفضيلات أساسية' : 'Essential Preference',
      purpose:
        locale === 'ar'
          ? 'حفظ اختيار اللغة العربية أو الإنجليزية واتجاه RTL/LTR.'
          : 'Persists selected English or Arabic storefront locale and RTL/LTR layout direction.',
      retention: locale === 'ar' ? 'محلي في المتصفح' : 'Local browser storage',
    },
    {
      id: 'st-theme',
      keyName: 'stepinside-theme',
      category: locale === 'ar' ? 'تفضيلات أساسية' : 'Essential Preference',
      purpose:
        locale === 'ar'
          ? 'حفظ وضع المظهر (فاتح / داكن / تلقائي).'
          : 'Stores light, dark, or system color-scheme preference.',
      retention: locale === 'ar' ? 'محلي في المتصفح' : 'Local browser storage',
    },
    {
      id: 'st-consent',
      keyName: 'stepinside-cookie-consent',
      category: locale === 'ar' ? 'موافقة التتبع' : 'Consent Record',
      purpose:
        locale === 'ar'
          ? 'تحديد ما إذا كان المستخدم قد سمح بتسجيل أحداث التفاعل ثلاثي الأبعاد.'
          : 'Controls whether first-party 3D & AR interaction events are posted to /api/analytics/events.',
      retention: locale === 'ar' ? 'محلي في المتصفح' : 'Local browser storage',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.legal }]} />
        <SectionHeading
          title={locale === 'ar' ? 'الخصوصية، الشروط، وحوكمة البيانات' : 'Privacy Policy, Terms & Data Governance'}
          subtitle={
            locale === 'ar'
              ? 'تفاصيل معالجة بيانات العملاء، وحقوق الملكية الفكرية للأصول ثلاثية الأبعاد، وضوابط التخزين المحلي في StepInside.'
              : 'Transparent policies covering inquiry data handling, 3D/WebAR asset licensing terms, and first-party browser storage preferences.'
          }
        />
      </div>

      {/* Consent Preference Control Card */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {locale === 'ar' ? 'حالة موافقة التحليلات الحالية' : 'First-Party Telemetry Preference'}
            </span>
            <StatusLabel
              label={
                cookieConsent === 'accepted'
                  ? locale === 'ar'
                    ? 'مفعّل'
                    : 'Accepted'
                  : cookieConsent === 'declined'
                    ? locale === 'ar'
                      ? 'مرفوض'
                      : 'Declined'
                    : locale === 'ar'
                      ? 'لم يحدد'
                      : 'Not Set'
              }
              tone={cookieConsent === 'accepted' ? 'success' : cookieConsent === 'declined' ? 'warning' : 'neutral'}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {locale === 'ar'
              ? 'يمكنك تعديل موافقتك على قياس تفاعلات العارض ثلاثي الأبعاد في أي وقت.'
              : 'Update whether StepInside records anonymous 3D viewer and WebAR usage events during your session.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <PrimaryButton
            type="button"
            size="sm"
            onClick={() => {
              setCookieConsent('accepted');
              pushToast('success', locale === 'ar' ? 'تم تفعيل قياس التجربة' : 'First-party analytics enabled');
            }}
          >
            {t.global.cookieAccept}
          </PrimaryButton>
          <SecondaryButton
            type="button"
            size="sm"
            onClick={() => {
              setCookieConsent('declined');
              pushToast('info', locale === 'ar' ? 'تم إيقاف تتبع التفاعلات' : 'Analytics tracking paused');
            }}
          >
            {t.global.cookieDecline}
          </SecondaryButton>
        </div>
      </Card>

      {/* Policy View Filter */}
      <div className="flex justify-start">
        <SegmentedControl
          size="sm"
          value={sectionView}
          onChange={setSectionView}
          ariaLabel="Legal policy filter"
          options={[
            { value: 'all', label: locale === 'ar' ? 'عرض الكل' : 'All Policies' },
            { value: 'privacy', label: locale === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy' },
            { value: 'terms', label: locale === 'ar' ? 'شروط الخدمة' : 'Terms of Service' },
          ]}
        />
      </div>

      {/* Policy Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(sectionView === 'all' || sectionView === 'privacy') && (
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'سياسة الخصوصية وحماية البيانات' : 'Privacy & Inquiry Data Policy'}
              </h2>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                {locale === 'ar'
                  ? 'تجمع StepInside Virtual Commerce (الإسكندرية، مصر) فقط البيانات التي يقدمها المستخدم طوعاً عبر نماذج طلب العروض أو الاشتراك في التحديثات.'
                  : 'StepInside Virtual Commerce (Alexandria, Egypt) collects only business contact details voluntarily submitted through demo inquiries, quote requests, or newsletter forms.'}
              </p>
              <p>
                {locale === 'ar'
                  ? 'لا نبيع بيانات العملاء لأي أطراف ثالثة، وتُستخدم المرفقات الهندسية حصراً لإعداد عروض الأسعار وتقدير نطاق النمذجة ثلاثية الأبعاد.'
                  : 'Submitted CAD references, floor plan uploads, and project descriptions are used exclusively to scope 3D modeling deliverables and prepare client quotations.'}
              </p>
              <p className="text-xs font-mono text-slate-500">
                Contact: info@stepinside.me · technicalsupport@stepinside.me
              </p>
            </div>
          </Card>
        )}

        {(sectionView === 'all' || sectionView === 'terms') && (
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {locale === 'ar' ? 'شروط الخدمة وتراخيص النماذج 3D' : 'Terms of Service & 3D Asset Licensing'}
              </h2>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                {locale === 'ar'
                  ? 'جميع الأسعار الموضحة في أداة تقدير النطاق استرشادية وتخضع للمراجعة الفنية وفق عدد القطع ومستوى التفاصيل والخامات المطلوبة.'
                  : 'Interactive estimator totals on the Pricing page provide planning guidance; final binding schedules and fees are confirmed via formal StepInside quotations.'}
              </p>
              <p>
                {locale === 'ar'
                  ? 'عند استكمال المشروع وسداد الدفعات المتفق عليها، يحصل العميل على حقوق نشر ملفات GLB/USDZ المعتمدة عبر قنواته الرقمية ومتاجره.'
                  : 'Upon project acceptance, clients receive commercial distribution rights to deploy delivered GLB, glTF, and USDZ assets across their storefronts and AR campaigns.'}
              </p>
            </div>
          </Card>
        )}
      </div>

      {/* Browser Storage Disclosure Table */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {locale === 'ar' ? 'سجل مفاتيح التخزين المحلي بالمتصفح' : 'First-Party Browser Storage Keys'}
        </h2>
        <DataTable
          data={storageRows}
          keyExtractor={(r) => r.id}
          columns={[
            {
              key: 'key',
              header: 'Key',
              cellClassName: 'font-mono text-xs font-semibold text-slate-900 dark:text-white',
              render: (r) => r.keyName,
            },
            {
              key: 'category',
              header: locale === 'ar' ? 'التصنيف' : 'Category',
              render: (r) => <StatusLabel label={r.category} tone="info" />,
            },
            {
              key: 'purpose',
              header: locale === 'ar' ? 'الغرض' : 'Purpose',
              render: (r) => <span className="text-slate-600 dark:text-slate-300">{r.purpose}</span>,
            },
            {
              key: 'retention',
              header: locale === 'ar' ? 'الاحتفاظ' : 'Storage Scope',
              render: (r) => <span className="text-xs text-slate-500">{r.retention}</span>,
            },
          ]}
        />
      </section>

      <Accordion
        items={[
          {
            id: 'gdpr-delete',
            title:
              locale === 'ar'
                ? 'كيف يمكنني طلب حذف بيانات استفسار أو مراجعتها؟'
                : 'How can I request access or deletion of submitted inquiry records?',
            content:
              locale === 'ar'
                ? 'أرسل رسالة من البريد المسجل إلى info@stepinside.me موضحاً اسم الشركة والرقم المرجعي ليتم حذف أو تحديث السجل خلال 5 أيام عمل.'
                : 'Email info@stepinside.me from your company domain with your reference ID to request record export, correction, or deletion within 5 business days.',
          },
        ]}
      />
    </div>
  );
};
