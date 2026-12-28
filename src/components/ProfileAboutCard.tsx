import { FormEvent, useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  FileText,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { SUGGESTED_HOBBIES } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { User } from '../types';

export const DEFAULT_CREATOR_ABOUT_BIO =
  'Creator & Member of Social India (S India) — Connecting people across India.';

const LEGACY_GENERIC_BIOS = new Set([
  'Social India — स्वतंत्र भारतीय सोशल मीडिया नेटवर्क का सदस्य।',
  'स्वतंत्र भारतीय सोशल मीडिया नेटवर्क का सदस्य।',
  'Member of the independent Social India network.',
]);

function resolveDisplayAboutBio(raw?: string | null): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed || LEGACY_GENERIC_BIOS.has(trimmed)) {
    return DEFAULT_CREATOR_ABOUT_BIO;
  }
  return trimmed;
}

interface ProfileAboutCardProps {
  user: User;
  canEdit?: boolean;
  onEdit?: () => void;
  onSaveAbout?: (patch: Partial<User>) => void;
}

export function ProfileAboutCard({
  user,
  canEdit = false,
  onEdit,
  onSaveAbout,
}: ProfileAboutCardProps) {
  const { t } = useLanguage();
  const about = t.profile.aboutSection;

  const [isEditingInline, setIsEditingInline] = useState(false);
  const [cityDraft, setCityDraft] = useState(() => user.city?.trim() ?? '');
  const [bioDraft, setBioDraft] = useState(() => resolveDisplayAboutBio(user.bio));
  const [hobbiesDraft, setHobbiesDraft] = useState<string[]>(() => user.hobbies ?? []);
  const [customHobbyInput, setCustomHobbyInput] = useState('');

  useEffect(() => {
    setIsEditingInline(false);
  }, [user.id, canEdit]);

  const workCombined = [user.workTitle?.trim(), user.workCompany?.trim()]
    .filter(Boolean)
    .join(' · ');
  const hobbies = user.hobbies ?? [];
  const effectiveBio = resolveDisplayAboutBio(user.bio);

  const infoRows = [
    {
      key: 'work',
      icon: Briefcase,
      label: about.workLabel,
      value: workCombined,
    },
    {
      key: 'qualification',
      icon: GraduationCap,
      label: about.qualificationLabel,
      value: user.qualification?.trim(),
    },
    {
      key: 'college',
      icon: Building2,
      label: about.collegeLabel,
      value: user.college?.trim(),
    },
    {
      key: 'location',
      icon: MapPin,
      label: about.locationLabel,
      value: user.city?.trim(),
    },
  ].filter((row) => Boolean(row.value));

  const handleStartEdit = () => {
    if (onSaveAbout) {
      setCityDraft(user.city?.trim() ?? '');
      setBioDraft(resolveDisplayAboutBio(user.bio));
      setHobbiesDraft(user.hobbies ?? []);
      setCustomHobbyInput('');
      setIsEditingInline(true);
      return;
    }
    onEdit?.();
  };

  const handleToggleHobby = (tag: string) => {
    setHobbiesDraft((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomHobby = () => {
    const trimmed = customHobbyInput.trim();
    if (!trimmed) return;
    setHobbiesDraft((prev) =>
      prev.some((h) => h.toLowerCase() === trimmed.toLowerCase()) ? prev : [...prev, trimmed]
    );
    setCustomHobbyInput('');
  };

  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!onSaveAbout) return;
    const nextBio = bioDraft.trim() || DEFAULT_CREATOR_ABOUT_BIO;
    onSaveAbout({
      city: cityDraft.trim(),
      bio: nextBio,
      hobbies: hobbiesDraft,
    });
    setIsEditingInline(false);
  };

  const allHobbyOptions = Array.from(new Set([...SUGGESTED_HOBBIES, ...hobbiesDraft]));

  return (
    <div className="bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-[#242429] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
          {about.title}
        </h3>
        {canEdit && (onSaveAbout || onEdit) && !isEditingInline && (
          <button
            type="button"
            onClick={handleStartEdit}
            className="min-h-[34px] px-3 py-1 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{about.editBtn}</span>
          </button>
        )}
        {isEditingInline && (
          <button
            type="button"
            onClick={() => setIsEditingInline(false)}
            aria-label={t.common.close}
            className="min-h-[34px] min-w-[34px] rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isEditingInline ? (
        <form onSubmit={handleSaveSubmit} className="space-y-3.5 pt-1">
          {/* Location */}
          <div>
            <label
              htmlFor="aboutEditLocation"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
            >
              <MapPin className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{about.locationLabel}</span>
            </label>
            <input
              id="aboutEditLocation"
              type="text"
              value={cityDraft}
              onChange={(e) => setCityDraft(e.target.value)}
              placeholder="e.g. Gaya Bihar, India"
              className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
            />
          </div>

          {/* Other Info / Bio */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="aboutEditBio"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8]"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>{about.bioLabel} / Bio</span>
              </label>
              {bioDraft.trim() !== DEFAULT_CREATOR_ABOUT_BIO && (
                <button
                  type="button"
                  onClick={() => setBioDraft(DEFAULT_CREATOR_ABOUT_BIO)}
                  className="text-[11px] font-semibold text-[#1877F2] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Use default creator bio
                </button>
              )}
            </div>
            <textarea
              id="aboutEditBio"
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder={DEFAULT_CREATOR_ABOUT_BIO}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2] resize-none"
            />
          </div>

          {/* Hobbies & Interests */}
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-2">
              <Sparkles className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{about.hobbiesLabel}</span>
            </span>
            <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
              {allHobbyOptions.map((tag) => {
                const active = hobbiesDraft.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleHobby(tag)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'btn-royal-glow'
                        : 'bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 hover:bg-zinc-200/70 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 shrink-0" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customHobbyInput}
                onChange={(e) => setCustomHobbyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomHobby();
                  }
                }}
                placeholder="Add custom hobby..."
                aria-label="Add custom hobby"
                className="flex-1 min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-xs text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
              />
              <button
                type="button"
                onClick={handleAddCustomHobby}
                disabled={!customHobbyInput.trim()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-[#242429]">
            <button
              type="button"
              onClick={() => setIsEditingInline(false)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 rounded-xl btn-royal-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-2.5">
          {infoRows.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {infoRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.key}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/60 dark:border-[#242429] flex items-start gap-2.5"
                  >
                    <Icon className="w-4 h-4 text-theme-accent mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8]">
                        {row.label}
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] break-words mt-0.5">
                        {row.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {effectiveBio && (
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/60 dark:border-[#242429] flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-theme-accent mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8]">
                  {about.bioLabel}
                </p>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-[#E4E6EB] leading-relaxed mt-0.5">
                  {effectiveBio}
                </p>
              </div>
            </div>
          )}

          {hobbies.length > 0 && (
            <div className="pt-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8] mb-2">
                <Sparkles className="w-3.5 h-3.5 text-theme-accent shrink-0" />
                <span>{about.hobbiesLabel}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {hobbies.map((hobby) => (
                  <span
                    key={hobby}
                    className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 text-xs font-semibold"
                  >
                    {hobby}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
