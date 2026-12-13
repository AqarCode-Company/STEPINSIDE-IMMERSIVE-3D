import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Globe, Monitor, Moon, Search, Sun } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { MOTION_EASE, MOTION_SPRING } from '../motion';
import { Modal, PrimaryButton, SearchInput, SecondaryButton, SegmentedControl, Tooltip } from '../ui';

export const WorkspaceToolbar: React.FC = () => {
  const { locale, setLocale, theme, setTheme, t, setSearchOpen, bootstrap } = useApp();

  return (
    <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-100/60 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="text-slate-600 dark:text-slate-400 truncate max-w-2xl">
          {bootstrap?.cms.announcementVisible ? bootstrap.cms.announcementText[locale] : t.hero.eyebrow}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.global.searchTrigger}</span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 hidden sm:inline">⌘K</span>
          </button>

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
  );
};

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, bootstrap, locale, navigate, t } = useApp();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!searchOpen) setQuery('');
  }, [searchOpen]);

  const results = useMemo(() => {
    if (!bootstrap) return [];
    const q = query.trim().toLowerCase();
    const items: Array<{ category: string; title: string; subtitle: string; onSelect: () => void }> = [];

    bootstrap.solutions.forEach((s) => {
      items.push({
        category: t.nav.solutions,
        title: s.title[locale],
        subtitle: s.summary[locale],
        onSelect: () => navigate('solutions', s.slug),
      });
    });

    bootstrap.industries.forEach((ind) => {
      items.push({
        category: t.nav.industries,
        title: ind.name[locale],
        subtitle: ind.focus[locale],
        onSelect: () => navigate('industries'),
      });
    });

    bootstrap.caseStudies.forEach((cs) => {
      items.push({
        category: t.nav.caseStudies,
        title: cs.title[locale],
        subtitle: cs.industry[locale],
        onSelect: () => navigate('case-studies'),
      });
    });

    bootstrap.models.forEach((m) => {
      items.push({
        category: t.nav.catalog,
        title: m.name,
        subtitle: `${m.format} · ${m.category} · ${m.polyCount.toLocaleString()} polys`,
        onSelect: () => navigate('studio', null, { model: m.modelType }),
      });
    });

    items.push(
      {
        category: t.nav.pricing,
        title: locale === 'ar' ? 'خطط الأسعار وحاسبة النطاق التفاعلية' : 'Pricing Plans & Scope Estimator',
        subtitle: locale === 'ar' ? 'احسب تكلفة النمذجة والواقع المعزز لمتجرك' : 'Estimate 3D modeling SKUs and WebAR rollout cost',
        onSelect: () => navigate('pricing'),
      },
      {
        category: t.nav.integrations,
        title: locale === 'ar' ? 'تكامل المتاجر وحزمة التطوير SDK' : 'Storefront Integrations & Embed SDK',
        subtitle: 'Salla · Shopify · WooCommerce · REST API · WebGL2 Diagnostic',
        onSelect: () => navigate('integrations'),
      },
      {
        category: t.nav.legal,
        title: locale === 'ar' ? 'سياسة الخصوصية والشروط وحوكمة البيانات' : 'Privacy Policy, Terms & Storage Governance',
        subtitle: 'First-party storage keys & CRM inquiry terms',
        onSelect: () => navigate('legal'),
      }
    );

    if (!q) return items.slice(0, 8);
    return items.filter(
      (i) => i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
    );
  }, [bootstrap, locale, navigate, query, t]);

  return (
    <Modal
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title={t.global.searchTrigger}
      icon={<Search className="w-4 h-4 text-blue-600" />}
      size="lg"
      noPadding
    >
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <SearchInput
          autoFocus
          size="md"
          value={query}
          onChange={setQuery}
          placeholder={t.global.searchPlaceholder}
        />
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {results.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{t.global.noResults}</div>
        ) : (
          results.map((item, idx) => (
            <button
              key={`${item.title}-${idx}`}
              type="button"
              onClick={() => {
                item.onSelect();
                setSearchOpen(false);
              }}
              className="w-full text-start px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-medium text-blue-600 dark:text-blue-400">{item.category}</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{item.subtitle}</div>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
};

export const CookieConsentBar: React.FC = () => {
  const { cookieConsent, setCookieConsent, navigate, t } = useApp();

  return (
    <AnimatePresence>
      {cookieConsent === null && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.24, ease: MOTION_EASE }}
          className="fixed bottom-4 start-4 z-40 max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xl"
        >
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t.global.cookieText}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PrimaryButton type="button" size="sm" onClick={() => setCookieConsent('accepted')}>
                {t.global.cookieAccept}
              </PrimaryButton>
              <SecondaryButton type="button" size="sm" onClick={() => setCookieConsent('declined')}>
                {t.global.cookieDecline}
              </SecondaryButton>
            </div>
            <button
              type="button"
              onClick={() => navigate('legal')}
              className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.nav.legal}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ScrollToTopButton: React.FC = () => {
  const { t } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 10 }}
          transition={MOTION_SPRING}
          className="fixed bottom-6 end-6 z-30"
        >
          <Tooltip label={t.global.backToTop} position="top">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label={t.global.backToTop}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
