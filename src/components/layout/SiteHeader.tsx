import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, Menu, Monitor, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import type { RouteView } from '../../types/platform';
import { MOTION_EASE, MOTION_SPRING } from '../motion';
import { IconButton, PrimaryButton, SecondaryButton, SegmentedControl } from '../ui';

export const SiteHeader: React.FC = () => {
  const { locale, setLocale, theme, setTheme, route, navigate, t, setSearchOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: Array<{ view: RouteView; label: string }> = [
    { view: 'solutions', label: t.nav.solutions },
    { view: 'studio', label: t.nav.studio },
    { view: 'catalog', label: t.nav.catalog },
    { view: 'pricing', label: t.nav.pricing },
    { view: 'admin', label: t.nav.admin },
  ];

  const handleNav = (view: RouteView) => {
    setMobileOpen(false);
    navigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single clean element) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('home');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 group"
        >
          <motion.svg
            whileHover={{ rotate: 6, scale: 1.04 }}
            transition={MOTION_SPRING}
            className="w-7 h-7 shrink-0"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            <rect width="40" height="40" rx="10" className="fill-slate-900 dark:fill-slate-800" />
            <path
              d="M11 14.5L20 9.5L29 14.5V25.5L20 30.5L11 25.5V14.5Z"
              stroke="#F8FAFC"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M20 9.5V20M20 20L29 14.5M20 20L11 14.5M20 20V30.5"
              stroke="#3B82F6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
          <span>{t.brand}</span>
        </a>

        {/* Zone 2: 5 concise single-line nav links with spring layoutId underline */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {navLinks.map((item) => {
            const isActive = route === item.view;
            return (
              <a
                key={item.view}
                href={`/${item.view === 'home' ? '' : item.view}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.view);
                }}
                className={`relative text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 ${
                  isActive
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="header-nav-indicator"
                    transition={MOTION_SPRING}
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <PrimaryButton type="button" size="sm" onClick={() => handleNav('contact')} className="sm:px-4 sm:py-2 sm:text-sm">
            {t.nav.requestDemo}
          </PrimaryButton>

          <IconButton
            size="md"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="md:hidden"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </IconButton>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17] px-4 py-4 space-y-4 overflow-hidden"
          >
            <div className="flex flex-col gap-1">
              {[
                { view: 'home' as RouteView, label: t.nav.home },
                { view: 'solutions' as RouteView, label: t.nav.solutions },
                { view: 'studio' as RouteView, label: t.nav.studio },
                { view: 'catalog' as RouteView, label: t.nav.catalog },
                { view: 'pricing' as RouteView, label: t.nav.pricing },
                { view: 'integrations' as RouteView, label: t.nav.integrations },
                { view: 'industries' as RouteView, label: t.nav.industries },
                { view: 'case-studies' as RouteView, label: t.nav.caseStudies },
                { view: 'about' as RouteView, label: t.nav.about },
                { view: 'contact' as RouteView, label: t.nav.contact },
                { view: 'legal' as RouteView, label: t.nav.legal },
                { view: 'admin' as RouteView, label: t.nav.admin },
              ].map((item) => (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNav(item.view)}
                  className={`w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                    route === item.view
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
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

              <SecondaryButton
                type="button"
                size="sm"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
              >
                <Search className="w-3.5 h-3.5" />
                <span>{t.global.searchTrigger}</span>
              </SecondaryButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
