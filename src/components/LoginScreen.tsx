import { FormEvent, useState } from 'react';
import { ArrowRight, Moon, Sun, Users, Zap } from 'lucide-react';
import { COVER_IMAGE_URL } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { QuickAccountProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';

interface LoginScreenProps {
  isDark: boolean;
  onToggleDark: () => void;
  onLogin: (name: string, contact: string) => void;
  onDemoLogin: () => void;
  knownAccounts?: QuickAccountProfile[];
  onQuickSwitchAccount?: (account: QuickAccountProfile) => void;
}

export function LoginScreen({
  isDark,
  onToggleDark,
  onLogin,
  onDemoLogin,
  knownAccounts = [],
  onQuickSwitchAccount,
}: LoginScreenProps) {
  const { language, setLanguage, t } = useLanguage();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedContact = contact.trim();

    if (!trimmedName) {
      setError(t.login.nameRequired);
      return;
    }
    if (!trimmedContact) {
      setError(t.login.contactRequired);
      return;
    }

    setError(null);
    onLogin(trimmedName, trimmedContact);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#000000] flex items-center justify-center p-4 sm:p-6 lg:p-10 transition-colors">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Editorial Brand Showcase */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-[#242429] rounded-2xl overflow-hidden">
          <div className="p-6 sm:p-8 lg:p-10">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <BrandLogo
                size="lg"
                title={t.common.brandName}
                subtitle={t.common.brandShort}
                headingLevel="h1"
              />

              <div className="flex items-center gap-2 shrink-0">
                {/* Language Switcher on Login Screen */}
                <div className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-[#1B1B1F]">
                  <button
                    type="button"
                    onClick={() => setLanguage('hi')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      language === 'hi'
                        ? 'btn-royal-glow'
                        : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB]'
                    }`}
                  >
                    हिन्दी
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      language === 'en'
                        ? 'btn-royal-glow'
                        : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB]'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={isDark ? t.login.switchToLight : t.login.switchToDark}
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200 dark:hover:bg-[#2A2A30] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <p className="mt-4 text-lg sm:text-xl font-medium text-slate-800 dark:text-[#E4E6EB] leading-snug text-balance">
              {t.login.tagline}
            </p>
            <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 dark:text-[#B0B3B8] leading-relaxed max-w-md">
              {t.login.subtitle}
            </p>
          </div>

          <div className="relative h-48 sm:h-64 lg:h-72 w-full mt-auto">
            <ResilientImage
              src={COVER_IMAGE_URL}
              alt={t.login.coverAlt}
              className="w-full h-full object-cover"
              fallbackLabel={t.common.brandName}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white flex items-center gap-2 text-xs sm:text-sm font-medium flex-wrap">
              <span>{t.login.featureLive}</span>
              <span aria-hidden="true">·</span>
              <span>{t.login.featureGroups}</span>
              <span aria-hidden="true">·</span>
              <span>{t.login.featureReels}</span>
              <span aria-hidden="true">·</span>
              <span>{t.login.featureMarket}</span>
            </div>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="lg:col-span-6 bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-[#242429] rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#E4E6EB] text-balance">
              {t.login.joinHeading}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-[#B0B3B8]">
              {t.login.joinSub}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="loginName" className="block text-sm font-medium text-slate-700 dark:text-[#B0B3B8] mb-1.5">
                {t.login.nameLabel}
              </label>
              <input
                id="loginName"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t.login.namePlaceholder}
                className="w-full min-h-[46px] px-4 py-2.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-[15px] text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 dark:placeholder:text-[#B0B3B8] focus:bg-white dark:focus:bg-[#1B1B1F] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="loginEmail" className="block text-sm font-medium text-slate-700 dark:text-[#B0B3B8] mb-1.5">
                {t.login.contactLabel}
              </label>
              <input
                id="loginEmail"
                type="text"
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t.login.contactPlaceholder}
                className="w-full min-h-[46px] px-4 py-2.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-[15px] text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 dark:placeholder:text-[#B0B3B8] focus:bg-white dark:focus:bg-[#1B1B1F] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2] transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-4 py-2.5"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 btn-royal-glow font-semibold text-[15px] rounded-xl flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>{t.login.submitBtn}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400 dark:text-[#B0B3B8]">
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#242429]" />
            <span>{t.login.orDivider}</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#242429]" />
          </div>

          <button
            type="button"
            onClick={onDemoLogin}
            className="w-full min-h-[48px] px-5 py-3 bg-[#138808] hover:bg-[#0f6d06] active:scale-[0.99] text-white font-semibold text-[15px] rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>{t.login.demoBtn}</span>
          </button>

          {onQuickSwitchAccount && knownAccounts.length > 1 && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#242429] space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-[#B0B3B8] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#1877F2]" />
                <span>
                  {language === 'hi'
                    ? 'या प्रोफ़ाइल चुनकर सीधे लॉगिन करें:'
                    : 'Or sign in directly as a member:'}
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {knownAccounts.slice(0, 5).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onQuickSwitchAccount(acc)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#242429] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <UserAvatar name={acc.name} sizeClass="w-5 h-5" textClass="text-[10px]" />
                    <span>{acc.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
