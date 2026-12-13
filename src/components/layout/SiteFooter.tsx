import React, { useState } from 'react';
import { Globe, Monitor, Moon, Sun } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { PrimaryButton, SegmentedControl, TextInput } from '../ui';

export const SiteFooter: React.FC = () => {
  const { locale, setLocale, theme, setTheme, navigate, t, bootstrap, pushToast } = useApp();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, locale }),
      });
      if (res.ok) {
        setEmail('');
        pushToast(
          'success',
          locale === 'ar' ? 'تم تسجيل بريدك الإلكتروني بنجاح' : 'Subscribed to StepInside updates.'
        );
      } else {
        pushToast('error', locale === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح' : 'Please enter a valid email address.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-4">
            <div className="text-lg font-bold text-slate-900 dark:text-white">{t.brand}</div>
            <p className="text-sm leading-relaxed">
              {locale === 'ar'
                ? 'منصة مصرية متخصصة في التجارة الافتراضية، والعرض ثلاثي الأبعاد، والواقع المعزز للتجارة الإلكترونية والعقارات.'
                : 'Egyptian virtual commerce technology studio building interactive 3D viewers, WebAR e-commerce, and real estate spatial tours.'}
            </p>
            <div className="text-xs space-y-1">
              <div>{bootstrap?.cms.headquarters[locale] || (locale === 'ar' ? 'الإسكندرية، مصر' : 'Alexandria, Egypt')}</div>
              <div>
                <a href={`mailto:${bootstrap?.cms.contactEmail || 'info@stepinside.me'}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                  {bootstrap?.cms.contactEmail || 'info@stepinside.me'}
                </a>
                <span className="mx-2" aria-hidden="true">·</span>
                <a href={`mailto:${bootstrap?.cms.supportEmail || 'technicalsupport@stepinside.me'}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                  {bootstrap?.cms.supportEmail || 'technicalsupport@stepinside.me'}
                </a>
              </div>
            </div>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{t.nav.solutions}</div>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => navigate('studio')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.studio}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('catalog')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.catalog}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('pricing')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.pricing}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('integrations')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.integrations}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('industries')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.industries}
                </button>
              </li>
            </ul>
          </div>

          {/* Company Links */}
          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{t.brand}</div>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => navigate('case-studies')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.caseStudies}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('about')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('contact')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.contact}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('legal')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.legal}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('admin')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  {t.nav.admin}
                </button>
              </li>
              <li>
                <a
                  href="https://eg.linkedin.com/company/stepinsidevcommerce"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter & Preferences */}
          <div className="md:col-span-4 space-y-4">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">{t.sections.newsletterTitle}</div>
            <form onSubmit={handleNewsletter} className="flex gap-2">
              <TextInput
                type="email"
                size="sm"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.sections.newsletterPlaceholder}
                aria-label={t.sections.newsletterPlaceholder}
                containerClassName="flex-1 min-w-0"
              />
              <PrimaryButton type="submit" size="sm" disabled={submitting}>
                {t.sections.subscribe}
              </PrimaryButton>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <SegmentedControl
                size="xs"
                value={locale}
                onChange={setLocale}
                leadingIcon={<Globe className="w-3 h-3" />}
                ariaLabel="Language"
                options={[
                  { value: 'en', label: 'EN' },
                  { value: 'ar', label: 'عربي' },
                ]}
              />

              <SegmentedControl
                size="xs"
                value={theme}
                onChange={setTheme}
                ariaLabel="Theme"
                options={[
                  { value: 'light', icon: <Sun className="w-3.5 h-3.5" />, ariaLabel: t.global.themeLight },
                  { value: 'dark', icon: <Moon className="w-3.5 h-3.5" />, ariaLabel: t.global.themeDark },
                  { value: 'system', icon: <Monitor className="w-3.5 h-3.5" />, ariaLabel: t.global.themeSystem },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <span>
            © {new Date().getFullYear()} StepInside Virtual Commerce · {locale === 'ar' ? 'الإسكندرية، مصر' : 'Alexandria, Egypt'}
          </span>
          <a
            href="https://stepinside.me/"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            stepinside.me
          </a>
        </div>
      </div>
    </footer>
  );
};
