import { FormEvent, useEffect, useState } from 'react';
import { Check, Plus, Users, X } from 'lucide-react';
import { getAvatarColor, getInitial } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { GroupItem } from '../types';

interface GroupsViewProps {
  groups: GroupItem[];
  searchQuery?: string;
  onToggleJoin: (groupId: string) => void;
  onCreateGroup: (name: string, category: string, description: string) => void;
}

type GroupCategoryKey = 'community' | 'tech' | 'travel' | 'food' | 'books' | 'sports';

const GROUP_CATEGORY_KEYS: GroupCategoryKey[] = [
  'community',
  'tech',
  'travel',
  'food',
  'books',
  'sports',
];

function mapGroupCategoryKey(raw: string): GroupCategoryKey | null {
  const lower = raw.trim().toLowerCase();
  if (lower === 'community' || raw === 'समुदाय') return 'community';
  if (lower === 'technology' || lower === 'tech' || raw === 'तकनीक') return 'tech';
  if (lower === 'travel' || raw === 'यात्रा') return 'travel';
  if (lower === 'food' || raw === 'खान-पान') return 'food';
  if (lower === 'books' || raw === 'किताबें') return 'books';
  if (lower === 'sports' || raw === 'खेल') return 'sports';
  return null;
}

export function GroupsView({
  groups,
  searchQuery = '',
  onToggleJoin,
  onCreateGroup,
}: GroupsViewProps) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'all' | 'joined'>('all');
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [categoryKey, setCategoryKey] = useState<GroupCategoryKey>('community');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isCreating) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCreating(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isCreating]);

  const joinedCount = groups.filter((g) => g.joined).length;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleGroups = groups.filter((g) => {
    if (filter === 'joined' && !g.joined) return false;
    if (!normalizedQuery) return true;
    return (
      g.name.toLowerCase().includes(normalizedQuery) ||
      g.category.toLowerCase().includes(normalizedQuery) ||
      g.description.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (!trimmedName) {
      setError(t.groups.nameRequired);
      return;
    }
    if (!trimmedDesc) {
      setError(t.groups.descRequired);
      return;
    }
    onCreateGroup(trimmedName, t.groups.categories[categoryKey], trimmedDesc);
    setName('');
    setDescription('');
    setCategoryKey('community');
    setError(null);
    setIsCreating(false);
  };

  return (
    <>
      <section aria-label={t.groups.sectionLabel} className="space-y-3">
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                {t.groups.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
                <span>{t.groups.totalGroups(groups.length)}</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>{t.groups.joinedCount(joinedCount)}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl btn-royal-glow text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.groups.newGroupBtn}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1B1B1F] rounded-xl self-start w-fit">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                filter === 'all'
                  ? 'btn-royal-glow'
                  : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB]'
              }`}
            >
              {t.groups.allGroupsTab}
            </button>
            <button
              type="button"
              onClick={() => setFilter('joined')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                filter === 'joined'
                  ? 'btn-royal-glow'
                  : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB]'
              }`}
            >
              {t.groups.myGroupsTab(joinedCount)}
            </button>
          </div>
        </div>

        {visibleGroups.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
            <Users className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-600 dark:text-[#B0B3B8]">
              {searchQuery ? t.groups.noSearchGroups(searchQuery) : t.groups.noJoinedGroups}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl divide-y divide-zinc-200/80 dark:divide-[#242429] overflow-hidden">
            {visibleGroups.map((group) => {
              const catKey = mapGroupCategoryKey(group.category);
              const catLabel = catKey ? t.groups.categories[catKey] : group.category;
              return (
                <div
                  key={group.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base shrink-0 ${getAvatarColor(
                        group.name
                      )}`}
                      aria-hidden="true"
                    >
                      {getInitial(group.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                        {group.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
                        <span>{catLabel}</span>
                        <span aria-hidden="true" className="mx-1.5">
                          ·
                        </span>
                        <span>{t.groups.membersCount(group.members.toLocaleString('en-IN'))}</span>
                      </p>
                      <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-1 leading-relaxed line-clamp-2">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleJoin(group.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      group.joined
                        ? 'border border-transparent bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB]'
                        : 'btn-royal-glow'
                    }`}
                  >
                    {group.joined ? (
                      <>
                        <Check className="w-4 h-4 text-[#138808] dark:text-emerald-400 shrink-0" />
                        <span>{t.groups.joinedBtn}</span>
                      </>
                    ) : (
                      <span>{t.groups.joinBtn}</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {isCreating && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.groups.modalAria}
          onClick={(e) => {
            e.stopPropagation();
            setIsCreating(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                {t.groups.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                aria-label={t.common.close}
                className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="grpName" className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1">
                  {t.groups.nameLabel}
                </label>
                <input
                  id="grpName"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.groups.namePlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                />
              </div>

              <div>
                <label htmlFor="grpCat" className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1">
                  {t.groups.categoryLabel}
                </label>
                <select
                  id="grpCat"
                  value={categoryKey}
                  onChange={(e) => setCategoryKey(e.target.value as GroupCategoryKey)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                >
                  {GROUP_CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {t.groups.categories[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="grpDesc" className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1">
                  {t.groups.descLabel}
                </label>
                <textarea
                  id="grpDesc"
                  rows={2}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.groups.descPlaceholder}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-sm font-semibold cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow text-sm font-semibold cursor-pointer"
                >
                  {t.groups.createBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
