'use client';
import { Bell, Search, Menu } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useTranslations, useLocale } from 'next-intl';
import LanguageSwitcher from './LanguageSwitcher';

export default function Header() {
  const t = useTranslations('common');
  const locale = useLocale();
  const { profile } = useAuthStore();

  const now = new Date().toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <header className="h-[60px] bg-white/80 backdrop-blur-sm border-b border-slate-200 flex items-center px-6 gap-4 sticky top-0 z-30">
      {/* Search */}
      <div className="flex-1 max-w-md relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder={t('search_placeholder')}
          className="input pl-9 py-1.5 text-sm bg-slate-50/60"
        />
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* Date */}
        <span className="text-xs text-slate-400 hidden lg:block capitalize mr-1">{now}</span>
        
        {/* Language Switcher */}
        <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />
        <LanguageSwitcher />

        {/* Notifications */}
        <div className="h-4 w-px bg-slate-200 mx-1" />
        <button className="btn-ghost relative">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
        </button>
      </div>
    </header>
  );
}
