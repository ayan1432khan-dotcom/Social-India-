import { FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AtSign,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  QUALIFICATION_PRESETS,
  SUGGESTED_HOBBIES,
  deriveUsername,
} from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { User, UserGender } from '../types';

interface PersonalDetailsFormProps {
  user: User;
  onSave: (patch: Partial<User>, previousName: string) => void;
  onCancel?: () => void;
}

function PersonalDetailsForm({ user, onSave, onCancel }: PersonalDetailsFormProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username || deriveUsername(user.name));
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || '');
  const [gender, setGender] = useState<UserGender>(user.gender || 'prefer_not_to_say');
  const [city, setCity] = useState(user.city || '');
  const [qualification, setQualification] = useState(user.qualification || '');
  const [college, setCollege] = useState(user.college || '');
  const [workTitle, setWorkTitle] = useState(user.workTitle || '');
  const [workCompany, setWorkCompany] = useState(user.workCompany || '');
  const [hobbies, setHobbies] = useState<string[]>(user.hobbies || []);
  const [customHobby, setCustomHobby] = useState('');
  const [bio, setBio] = useState(user.bio);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(user.name);
    setUsername(user.username || deriveUsername(user.name));
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setDateOfBirth(user.dateOfBirth || '');
    setGender(user.gender || 'prefer_not_to_say');
    setCity(user.city || '');
    setQualification(user.qualification || '');
    setCollege(user.college || '');
    setWorkTitle(user.workTitle || '');
    setWorkCompany(user.workCompany || '');
    setHobbies(user.hobbies || []);
    setBio(user.bio);
  }, [user]);

  const toggleHobby = (tag: string) => {
    setHobbies((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomHobby = () => {
    const trimmed = customHobby.trim();
    if (!trimmed) return;
    if (!hobbies.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
      setHobbies((prev) => [...prev, trimmed]);
    }
    setCustomHobby('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedHandle = username.trim().replace(/^@+/, '').replace(/\s+/g, '.').toLowerCase();

    if (!trimmedName) {
      setError(t.profile.personalDetails.nameRequired);
      return;
    }
    if (!trimmedHandle) {
      setError(t.profile.personalDetails.usernameRequired);
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const primaryContact = trimmedEmail || trimmedPhone || user.contact;

    setError(null);
    onSave(
      {
        name: trimmedName,
        username: trimmedHandle,
        email: trimmedEmail,
        phone: trimmedPhone,
        contact: primaryContact,
        dateOfBirth: dateOfBirth.trim(),
        gender,
        city: city.trim(),
        qualification: qualification.trim(),
        college: college.trim(),
        workTitle: workTitle.trim(),
        workCompany: workCompany.trim(),
        hobbies,
        bio: bio.trim() || user.bio,
      },
      user.name
    );

    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onCancel?.();
    }, 900);
  };

  const allHobbyTags = Array.from(new Set([...SUGGESTED_HOBBIES, ...hobbies]));

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pdName"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.fullNameLabel}
          </label>
          <input
            id="pdName"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t.profile.personalDetails.fullNamePlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>

        <div>
          <label
            htmlFor="pdUsername"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.usernameLabel}
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400"
            >
              @
            </span>
            <input
              id="pdUsername"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value.replace(/^@+/, ''));
                if (error) setError(null);
              }}
              placeholder={t.profile.personalDetails.usernamePlaceholder}
              className="w-full min-h-[42px] pl-8 pr-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pdEmail"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.emailLabel}
          </label>
          <input
            id="pdEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.profile.personalDetails.emailPlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>

        <div>
          <label
            htmlFor="pdPhone"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.phoneLabel}
          </label>
          <input
            id="pdPhone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.profile.personalDetails.phonePlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pdDob"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.dobLabel}
          </label>
          <input
            id="pdDob"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>

        <div>
          <label
            htmlFor="pdGender"
            className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            {t.profile.personalDetails.genderLabel}
          </label>
          <select
            id="pdGender"
            value={gender}
            onChange={(e) => setGender(e.target.value as UserGender)}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          >
            <option value="male">{t.profile.personalDetails.genderOptions.male}</option>
            <option value="female">{t.profile.personalDetails.genderOptions.female}</option>
            <option value="other">{t.profile.personalDetails.genderOptions.other}</option>
            <option value="prefer_not_to_say">
              {t.profile.personalDetails.genderOptions.prefer_not_to_say}
            </option>
          </select>
        </div>
      </div>

      {/* Location */}
      <div>
        <label
          htmlFor="pdCity"
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
        >
          <MapPin className="w-3.5 h-3.5 text-theme-accent" />
          <span>{t.profile.personalDetails.cityLabel}</span>
        </label>
        <input
          id="pdCity"
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder={t.profile.personalDetails.cityPlaceholder}
          className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
        />
      </div>

      {/* Qualification & College / University */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pdQualification"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            <GraduationCap className="w-3.5 h-3.5 text-theme-accent" />
            <span>{t.profile.personalDetails.qualificationLabel}</span>
          </label>
          <input
            id="pdQualification"
            type="text"
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            placeholder={t.profile.personalDetails.qualificationPlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
          <div className="mt-1.5 flex items-center gap-1 flex-wrap">
            {QUALIFICATION_PRESETS.slice(0, 6).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQualification(q)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  qualification === q
                    ? 'btn-royal-glow'
                    : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-200 dark:hover:bg-[#2A2A30]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="pdCollege"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            <Building2 className="w-3.5 h-3.5 text-theme-accent" />
            <span>{t.profile.personalDetails.collegeLabel}</span>
          </label>
          <input
            id="pdCollege"
            type="text"
            value={college}
            onChange={(e) => setCollege(e.target.value)}
            placeholder={t.profile.personalDetails.collegePlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>
      </div>

      {/* Work / Profession */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pdWorkTitle"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            <Briefcase className="w-3.5 h-3.5 text-theme-accent" />
            <span>{t.profile.personalDetails.workTitleLabel}</span>
          </label>
          <input
            id="pdWorkTitle"
            type="text"
            value={workTitle}
            onChange={(e) => setWorkTitle(e.target.value)}
            placeholder={t.profile.personalDetails.workTitlePlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>

        <div>
          <label
            htmlFor="pdWorkCompany"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
          >
            <Building2 className="w-3.5 h-3.5 text-theme-accent" />
            <span>{t.profile.personalDetails.workCompanyLabel}</span>
          </label>
          <input
            id="pdWorkCompany"
            type="text"
            value={workCompany}
            onChange={(e) => setWorkCompany(e.target.value)}
            placeholder={t.profile.personalDetails.workCompanyPlaceholder}
            className="w-full min-h-[42px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />
        </div>
      </div>

      {/* Hobbies (Selectable tags + Custom input) */}
      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-theme-accent" />
          <span>{t.profile.personalDetails.hobbiesLabel}</span>
        </label>
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          {allHobbyTags.map((tag) => {
            const active = hobbies.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleHobby(tag)}
                aria-pressed={active}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1 ${
                  active
                    ? 'btn-royal-glow'
                    : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
                }`}
              >
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customHobby}
            onChange={(e) => setCustomHobby(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomHobby();
              }
            }}
            placeholder={t.profile.personalDetails.hobbiesPlaceholder}
            className="flex-1 min-h-[38px] px-3 py-1.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
          />
          <button
            type="button"
            onClick={handleAddCustomHobby}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-theme-accent" />
            <span>{t.profile.personalDetails.addHobbyBtn}</span>
          </button>
        </div>
      </div>

      {/* Other Info / Bio */}
      <div>
        <label
          htmlFor="pdBio"
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1"
        >
          <FileText className="w-3.5 h-3.5 text-theme-accent" />
          <span>{t.profile.personalDetails.bioLabel}</span>
        </label>
        <textarea
          id="pdBio"
          rows={2}
          maxLength={240}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t.profile.bioPlaceholder}
          className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {savedNotice && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t.profile.personalDetails.savedToast}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {t.common.cancel}
          </button>
        )}
        <button
          type="submit"
          className="min-h-[42px] px-5 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold cursor-pointer"
        >
          {t.profile.personalDetails.saveChangesBtn}
        </button>
      </div>
    </form>
  );
}

interface PersonalDetailsSummaryProps {
  user: User;
  onSave: (patch: Partial<User>, previousName: string) => void;
}

export function PersonalDetailsInlineSection({ user, onSave }: PersonalDetailsSummaryProps) {
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);

  const displayGender =
    t.profile.personalDetails.genderOptions[user.gender || 'prefer_not_to_say'];
  const workDisplay = [user.workTitle?.trim(), user.workCompany?.trim()]
    .filter(Boolean)
    .join(' · ');

  const rows = [
    {
      icon: UserIcon,
      label: t.profile.personalDetails.fullNameLabel,
      value: user.name,
    },
    {
      icon: AtSign,
      label: t.profile.personalDetails.usernameLabel,
      value: `@${user.username || deriveUsername(user.name)}`,
    },
    {
      icon: Mail,
      label: t.profile.personalDetails.emailLabel,
      value: user.email || t.profile.personalDetails.notSet,
    },
    {
      icon: Phone,
      label: t.profile.personalDetails.phoneLabel,
      value: user.phone || t.profile.personalDetails.notSet,
    },
    {
      icon: Calendar,
      label: t.profile.personalDetails.dobLabel,
      value: user.dateOfBirth || t.profile.personalDetails.notSet,
    },
    {
      icon: UserIcon,
      label: t.profile.personalDetails.genderLabel,
      value: displayGender,
    },
    {
      icon: MapPin,
      label: t.profile.personalDetails.cityLabel,
      value: user.city || t.profile.personalDetails.notSet,
    },
    {
      icon: GraduationCap,
      label: t.profile.personalDetails.qualificationLabel,
      value: user.qualification || t.profile.personalDetails.notSet,
    },
    {
      icon: Building2,
      label: t.profile.personalDetails.collegeLabel,
      value: user.college || t.profile.personalDetails.notSet,
    },
    {
      icon: Briefcase,
      label: t.profile.aboutSection.workLabel,
      value: workDisplay || t.profile.personalDetails.notSet,
    },
    {
      icon: Sparkles,
      label: t.profile.personalDetails.hobbiesLabel,
      value:
        user.hobbies && user.hobbies.length > 0
          ? user.hobbies.join(', ')
          : t.profile.personalDetails.notSet,
    },
    {
      icon: FileText,
      label: t.profile.personalDetails.bioLabel,
      value: user.bio || t.profile.personalDetails.notSet,
    },
  ];

  return (
    <div className="space-y-3.5">
      {isEditing ? (
        <PersonalDetailsForm
          user={user}
          onSave={onSave}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/70 dark:border-[#242429] flex items-start gap-2.5"
                >
                  <Icon className="w-4 h-4 text-theme-accent mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8]">
                      {row.label}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate mt-0.5">
                      {row.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="min-h-[40px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.profile.personalDetails.editProfileBtn}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

interface PersonalDetailsModalProps {
  isOpen: boolean;
  user: User;
  onClose: () => void;
  onSave: (patch: Partial<User>, previousName: string) => void;
}

export function PersonalDetailsModal({
  isOpen,
  user,
  onClose,
  onSave,
}: PersonalDetailsModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.profile.personalDetails.modalTitle}
      style={{ zIndex: 9999 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
              {t.profile.personalDetails.modalTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5">
              {t.profile.personalDetails.sectionSub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[42px] min-w-[42px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <PersonalDetailsForm user={user} onSave={onSave} onCancel={onClose} />
      </div>
    </div>,
    document.body
  );
}
