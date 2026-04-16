'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/routing';
import { Languages } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('common');

  const toggleLanguage = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale });
  };

  return (
    <div className="flex items-center gap-1.5 bg-slate-100/50 p-1 rounded-lg border border-slate-200/60">
      <button
        onClick={() => toggleLanguage('ru')}
        className={cn(
          'px-2 py-1 text-[10px] font-bold rounded-md transition-all duration-200 uppercase tracking-wider',
          locale === 'ru' 
            ? 'bg-white text-brand-600 shadow-sm' 
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        RU
      </button>
      <button
        onClick={() => toggleLanguage('en')}
        className={cn(
          'px-2 py-1 text-[10px] font-bold rounded-md transition-all duration-200 uppercase tracking-wider',
          locale === 'en' 
            ? 'bg-white text-brand-600 shadow-sm' 
            : 'text-slate-400 hover:text-slate-600'
        )}
      >
        EN
      </button>
    </div>
  );
}
