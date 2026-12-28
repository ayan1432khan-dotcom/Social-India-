import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Unlock,
} from 'lucide-react';
import { DEFAULT_USER_PASSWORD } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { ActiveSession, FuturePostPrivacy, User } from '../types';

interface PrivacySecuritySectionProps {
  user: User;
  sessions: ActiveSession[];
  onUpdateUserSettings: (patch: Partial<User>) => void;
  onLogoutAllDevices: () => void;
}

const DEMO_2FA_CODE = '482910';

export function PrivacySecuritySection({
  user,
  sessions,
  onUpdateUserSettings,
  onLogoutAllDevices,
}: PrivacySecuritySectionProps) {
  const { t } = useLanguage();

  // Change Password State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordToast, setPasswordToast] = useState<string | null>(null);

  // Two-Factor Authentication Setup State
  const [isSettingUp2FA, setIsSettingUp2FA] = useState(false);
  const [code2FA, setCode2FA] = useState('');
  const [error2FA, setError2FA] = useState<string | null>(null);
  const [toast2FA, setToast2FA] = useState<string | null>(null);

  // Sessions State
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    const expectedOld = user.password || DEFAULT_USER_PASSWORD;

    if (oldPassword !== expectedOld) {
      setPasswordError(t.profile.privacySecurity.passwordOldError);
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError(t.profile.privacySecurity.passwordLengthError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.profile.privacySecurity.passwordMismatchError);
      return;
    }

    setPasswordError(null);
    onUpdateUserSettings({ password: newPassword });
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordToast(t.profile.privacySecurity.passwordUpdatedToast);
    setTimeout(() => setPasswordToast(null), 3200);
  };

  const handleToggle2FA = () => {
    if (user.twoFactorEnabled) {
      onUpdateUserSettings({ twoFactorEnabled: false });
      setIsSettingUp2FA(false);
      setCode2FA('');
      setError2FA(null);
      setToast2FA(t.profile.privacySecurity.twoFactorDisabledToast);
      setTimeout(() => setToast2FA(null), 3000);
    } else {
      setError2FA(null);
      setCode2FA('');
      setIsSettingUp2FA((prev) => !prev);
    }
  };

  const handleVerify2FA = (e: FormEvent) => {
    e.preventDefault();
    if (code2FA.trim() !== DEMO_2FA_CODE) {
      setError2FA(t.profile.privacySecurity.twoFactorCodeError);
      return;
    }
    setError2FA(null);
    setIsSettingUp2FA(false);
    setCode2FA('');
    onUpdateUserSettings({ twoFactorEnabled: true });
    setToast2FA(t.profile.privacySecurity.twoFactorEnabledToast);
    setTimeout(() => setToast2FA(null), 3200);
  };

  const getDeviceLabel = (deviceType: ActiveSession['deviceType']) => {
    if (deviceType === 'android') return t.profile.privacySecurity.androidDevice;
    if (deviceType === 'ios') return t.profile.privacySecurity.iosDevice;
    return t.profile.privacySecurity.desktopDevice;
  };

  return (
    <div className="space-y-4">
      {/* 1. Lock Profile Control */}
      <div className="p-3.5 rounded-xl bg-[#1877F2]/[0.05] dark:bg-[#1877F2]/10 border border-[#1877F2]/20 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
            {user.isProfileLocked ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Unlock className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.profile.lockProfile.toggleTitle}
            </p>
            <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5 leading-snug">
              {t.profile.lockProfile.toggleSub}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateUserSettings({ isProfileLocked: !user.isProfileLocked })
          }
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            user.isProfileLocked
              ? 'btn-royal-glow'
              : 'bg-white dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-100'
          }`}
        >
          {user.isProfileLocked
            ? t.profile.lockProfile.unlockBtn
            : t.profile.lockProfile.lockBtn}
        </button>
      </div>

      {/* 2. Who Can See Your Future Posts (Dropdown Selector) */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-2">
        <label
          htmlFor="futurePostsSelect"
          className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]"
        >
          <Eye className="w-4 h-4 text-[#1877F2] shrink-0" />
          <span>{t.profile.privacySecurity.futurePostsLabel}</span>
        </label>
        <select
          id="futurePostsSelect"
          value={user.privacyMode || 'public'}
          onChange={(e) =>
            onUpdateUserSettings({
              privacyMode: e.target.value as FuturePostPrivacy,
            })
          }
          className="w-full min-h-[42px] px-3.5 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
        >
          <option value="public">{t.profile.privacyPublicBtn}</option>
          <option value="friends">{t.profile.privacyFriendsBtn}</option>
          <option value="only_me">{t.profile.privacyOnlyMeBtn}</option>
        </select>
      </div>

      {/* 3. Two-Factor Authentication (2FA) */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#138808] dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.profile.privacySecurity.twoFactorTitle}
                </p>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    user.twoFactorEnabled
                      ? 'bg-[#138808]/12 text-[#138808] dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-[#111113] dark:text-[#B0B3B8]'
                  }`}
                >
                  {user.twoFactorEnabled
                    ? t.profile.privacySecurity.twoFactorEnabledBadge
                    : t.profile.privacySecurity.twoFactorDisabledBadge}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 leading-snug">
                {t.profile.privacySecurity.twoFactorSub}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(user.twoFactorEnabled)}
            onClick={handleToggle2FA}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              user.twoFactorEnabled
                ? 'bg-[#1877F2]'
                : 'bg-slate-300 dark:bg-[#2A2A30]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                user.twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {isSettingUp2FA && !user.twoFactorEnabled && (
          <form
            onSubmit={handleVerify2FA}
            className="pt-2.5 border-t border-slate-200/80 dark:border-[#242429] space-y-2.5"
          >
            <p className="text-xs text-slate-700 dark:text-[#E4E6EB]">
              {t.profile.privacySecurity.twoFactorSetupPrompt}
            </p>
            <p className="inline-block px-2.5 py-1 rounded-lg bg-[#1877F2]/10 text-[#1877F2] dark:text-[#60A5FA] text-xs font-bold tabular-nums">
              {t.profile.privacySecurity.twoFactorDemoCodeNote(DEMO_2FA_CODE)}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code2FA}
                onChange={(e) => {
                  setCode2FA(e.target.value);
                  if (error2FA) setError2FA(null);
                }}
                aria-label={t.profile.privacySecurity.twoFactorCodeLabel}
                placeholder={t.profile.privacySecurity.twoFactorCodePlaceholder}
                className="flex-1 min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
              />
              <button
                type="submit"
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.profile.privacySecurity.twoFactorVerifyBtn}
              </button>
            </div>
            {error2FA && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {error2FA}
              </p>
            )}
          </form>
        )}

        {toast2FA && (
          <div
            role="status"
            className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast2FA}</span>
          </div>
        )}
      </div>

      {/* 4. Change Password Form */}
      <form
        onSubmit={handlePasswordSubmit}
        className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-3"
      >
        <div className="flex items-start gap-2.5">
          <KeyRound className="w-4 h-4 text-[#1877F2] mt-0.5 shrink-0" />
          <div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.profile.privacySecurity.changePasswordTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.privacySecurity.changePasswordSub}
            </p>
            {(!user.password || user.password === DEFAULT_USER_PASSWORD) && (
              <p className="text-[11px] font-semibold text-[#1877F2] dark:text-[#60A5FA] mt-1">
                {t.profile.privacySecurity.starterHint}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => {
              setOldPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            aria-label={t.profile.privacySecurity.oldPasswordLabel}
            placeholder={t.profile.privacySecurity.oldPasswordLabel}
            className="w-full min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              aria-label={t.profile.privacySecurity.newPasswordLabel}
              placeholder={t.profile.privacySecurity.newPasswordLabel}
              className="w-full min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              aria-label={t.profile.privacySecurity.confirmPasswordLabel}
              placeholder={t.profile.privacySecurity.confirmPasswordLabel}
              className="w-full min-h-[40px] px-3.5 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
            />
          </div>
        </div>

        {passwordError && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {passwordError}
          </p>
        )}

        {passwordToast && (
          <div
            role="status"
            className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{passwordToast}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[40px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold cursor-pointer"
          >
            {t.profile.privacySecurity.updatePasswordBtn}
          </button>
        </div>
      </form>

      {/* 5. Login Activity / Active Sessions */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] space-y-3">
        <div>
          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
            {t.profile.privacySecurity.sessionsTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5">
            {t.profile.privacySecurity.sessionsSub}
          </p>
        </div>

        <div className="divide-y divide-slate-200/80 dark:divide-[#242429] rounded-xl bg-white dark:bg-[#111113] border border-slate-200/70 dark:border-[#242429] overflow-hidden">
          {sessions.map((session) => {
            const DeviceIcon =
              session.deviceType === 'desktop' ? Laptop : Smartphone;
            const statusText = session.isCurrent
              ? t.profile.privacySecurity.activeNow
              : t.profile.privacySecurity.recentSession(session.lastActive || '2h');
            return (
              <div
                key={session.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      session.isCurrent
                        ? 'bg-[#1877F2]/12 text-[#1877F2] dark:text-[#60A5FA]'
                        : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-500 dark:text-[#B0B3B8]'
                    }`}
                  >
                    <DeviceIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                      {getDeviceLabel(session.deviceType)} · {user.city || session.location}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        session.isCurrent
                          ? 'text-[#138808] dark:text-emerald-400 font-semibold'
                          : 'text-slate-500 dark:text-[#B0B3B8]'
                      }`}
                    >
                      {statusText}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {confirmLogoutAll ? (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 space-y-2.5">
            <p className="text-xs font-semibold text-red-700 dark:text-red-300">
              {t.profile.privacySecurity.logoutAllConfirmTitle}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmLogoutAll(false);
                  onLogoutAllDevices();
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                {t.profile.privacySecurity.logoutAllConfirmBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogoutAll(false)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#111113] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmLogoutAll(true)}
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.profile.privacySecurity.logoutAllBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
