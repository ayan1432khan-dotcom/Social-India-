import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Inbox,
  Megaphone,
  PhoneCall,
  Send,
  Shield,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { AdminControlConfig, CallMode, SupportTicket } from '../types';

interface AdminControlPanelModalProps {
  isOpen: boolean;
  adminName: string;
  config: AdminControlConfig;
  tickets: SupportTicket[];
  onClose: () => void;
  onRefreshTickets: () => Promise<void>;
  onUpdateConfig: (patch: Partial<AdminControlConfig>) => Promise<void>;
  onReplyTicket: (ticketId: string, text: string) => Promise<void>;
  onUpdateTicketStatus: (
    ticketId: string,
    status: SupportTicket['status']
  ) => Promise<void>;
  onShowToast?: (msg: string) => void;
}

type AdminPanelTab = 'tickets' | 'banner' | 'calls';

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminControlPanelModal({
  isOpen,
  adminName,
  config,
  tickets,
  onClose,
  onRefreshTickets,
  onUpdateConfig,
  onReplyTicket,
  onUpdateTicketStatus,
  onShowToast,
}: AdminControlPanelModalProps) {
  const [activeTab, setActiveTab] = useState<AdminPanelTab>('tickets');
  const [ticketFilter, setTicketFilter] = useState<'all' | SupportTicket['status']>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [bannerEnabled, setBannerEnabled] = useState(config.bannerEnabled);
  const [bannerText, setBannerText] = useState(config.bannerText);
  const [bannerTone, setBannerTone] = useState<'update' | 'maintenance'>(config.bannerTone);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  useEffect(() => {
    setBannerEnabled(config.bannerEnabled);
    setBannerText(config.bannerText);
    setBannerTone(config.bannerTone);
  }, [config]);

  useEffect(() => {
    if (!isOpen) return;
    void onRefreshTickets();
  }, [isOpen, onRefreshTickets]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'all') return tickets;
    return tickets.filter((t) => t.status === ticketFilter);
  }, [tickets, ticketFilter]);

  const openTicketCount = useMemo(
    () => tickets.filter((t) => t.status === 'open').length,
    [tickets]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSaveBanner = async () => {
    setIsSavingConfig(true);
    try {
      await onUpdateConfig({
        bannerEnabled,
        bannerText: bannerText.trim() || 'New Social India Update Available!',
        bannerTone,
      });
      onShowToast?.(
        bannerEnabled ? 'Live Alert Banner published ✓' : 'Alert Banner turned off ✓'
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleSwitchCallMode = async (mode: CallMode) => {
    await onUpdateConfig({ callMode: mode });
    onShowToast?.(
      mode === 'hd'
        ? 'Switched to In-App HD Video/Audio Call ✓'
        : 'Switched to Safe Direct Fallback Mode ✓'
    );
  };

  const handleSendAdminReply = async (ticketId: string) => {
    const text = (replyDrafts[ticketId] ?? '').trim();
    if (!text) return;
    setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
    await onReplyTicket(ticketId, text);
    onShowToast?.('Reply sent to user ✓');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Control Panel"
      className="fixed inset-0 z-[10025] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        aria-hidden="true"
        data-overlay-backdrop="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full sm:max-w-2xl h-[90vh] sm:h-[84vh] max-h-[780px] bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Owner Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-amber-300" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold truncate">
                Admin Control Panel
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Owner Console · {adminName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Control Panel"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Admin Control Tabs */}
        <div className="px-3 py-2 border-b border-slate-200 dark:border-[#242429] bg-slate-50 dark:bg-[#09090B] grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'tickets'
                ? 'btn-royal-glow'
                : 'bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] border border-slate-200 dark:border-[#2A2A30]'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Tickets</span>
            {openTicketCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] leading-none font-extrabold">
                {openTicketCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('banner')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'banner'
                ? 'btn-royal-glow'
                : 'bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] border border-slate-200 dark:border-[#2A2A30]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Alert Banner</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('calls')}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'calls'
                ? 'btn-royal-glow'
                : 'bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] border border-slate-200 dark:border-[#2A2A30]'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Call Mode</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5 bg-[#F4F6F9] dark:bg-[#09090B]">
          {/* TAB 1: User Support Tickets Inbox */}
          {activeTab === 'tickets' && (
            <>
              <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(['all', 'open', 'replied', 'resolved'] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setTicketFilter(statusKey)}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer whitespace-nowrap transition-colors ${
                      ticketFilter === statusKey
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'bg-white dark:bg-[#161619] text-slate-600 dark:text-[#B0B3B8] border border-slate-200 dark:border-[#242429]'
                    }`}
                  >
                    {statusKey}
                  </button>
                ))}
              </div>

              {filteredTickets.length === 0 ? (
                <div className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-8 text-center space-y-2">
                  <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                    No support tickets in this view
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                    Messages and bug reports sent from Help &amp; Support Chat appear here automatically.
                  </p>
                </div>
              ) : (
                filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-3.5 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                          {ticket.userName}
                          {ticket.userCity ? (
                            <span className="font-normal text-slate-500 dark:text-[#B0B3B8]">
                              {' '}
                              · {ticket.userCity}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[11px] font-semibold text-[#1877F2] dark:text-[#60A5FA]">
                          {ticket.topic} · {formatTimestamp(ticket.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ticket.status === 'resolved'
                              ? 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300'
                              : ticket.status === 'replied'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}
                        >
                          {ticket.status}
                        </span>
                        {ticket.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => void onUpdateTicketStatus(ticket.id, 'resolved')}
                            title="Mark Resolved"
                            className="min-h-[28px] px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Resolve</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-800 dark:text-[#E4E6EB] whitespace-pre-line">
                      {ticket.message}
                    </p>

                    {ticket.screenshotUrl && (
                      <img
                        src={ticket.screenshotUrl}
                        alt="User bug screenshot"
                        className="max-h-40 w-auto rounded-xl border border-slate-200 dark:border-[#2A2A30] object-cover"
                      />
                    )}

                    {ticket.replies.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-[#242429] space-y-1.5">
                        {ticket.replies.map((rep) => (
                          <div
                            key={rep.id}
                            className={`rounded-xl px-3 py-2 text-xs ${
                              rep.senderRole === 'admin'
                                ? 'bg-[#1877F2]/10 border border-[#1877F2]/25 text-slate-900 dark:text-[#E4E6EB]'
                                : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-800 dark:text-[#E4E6EB]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#1877F2] dark:text-[#60A5FA]">
                                {rep.senderName}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatTimestamp(rep.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 whitespace-pre-line">{rep.text}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendAdminReply(ticket.id);
                      }}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={replyDrafts[ticket.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value,
                          }))
                        }
                        placeholder={`Reply directly to ${ticket.userName}...`}
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] text-xs text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:border-[#1877F2]"
                      />
                      <button
                        type="submit"
                        disabled={!(replyDrafts[ticket.id] ?? '').trim()}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl btn-royal-glow text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Reply</span>
                      </button>
                    </form>
                  </div>
                ))
              )}
            </>
          )}

          {/* TAB 2: Live App Update / Maintenance Alert Banner */}
          {activeTab === 'banner' && (
            <div className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-4 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                    App Update / Maintenance Alert Banner
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5">
                    Display a live announcement bar across the top of Social India for all users.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={bannerEnabled}
                  onClick={() => setBannerEnabled((prev) => !prev)}
                  className={`w-12 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 cursor-pointer ${
                    bannerEnabled
                      ? 'bg-[#1877F2] justify-end'
                      : 'bg-slate-300 dark:bg-[#2A2A30] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBannerTone('update')}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    bannerTone === 'update'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-[#1877F2] text-[#1877F2] dark:text-[#60A5FA]'
                      : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200 dark:border-[#2A2A30] text-slate-600 dark:text-[#B0B3B8]'
                  }`}
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Update Alert</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBannerTone('maintenance')}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    bannerTone === 'maintenance'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200 dark:border-[#2A2A30] text-slate-600 dark:text-[#B0B3B8]'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Maintenance Notice</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-[#E4E6EB]">
                  Banner Message
                </label>
                <textarea
                  rows={2}
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  placeholder="New Social India Update Available!"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:border-[#1877F2] resize-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBannerTone('update');
                      setBannerText(
                        'New Social India Update Available! Enjoy faster HD calls & 3D stickers.'
                      );
                    }}
                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] cursor-pointer"
                  >
                    Preset: New Update
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerTone('maintenance');
                      setBannerText(
                        'Scheduled server maintenance in progress — Safe Call Fallback Mode is enabled.'
                      );
                    }}
                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] cursor-pointer"
                  >
                    Preset: Maintenance
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isSavingConfig}
                onClick={() => void handleSaveBanner()}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {isSavingConfig ? 'Saving...' : 'Save & Publish Banner'}
              </button>
            </div>
          )}

          {/* TAB 3: Global Call Mode Switch */}
          {activeTab === 'calls' && (
            <div className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-4 space-y-4 shadow-xs">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                  Global Calling Mode Switch
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5">
                  Switch instantly between In-App HD WebRTC Calls and Safe Direct Phone Fallback during server maintenance.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleSwitchCallMode('hd')}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 cursor-pointer transition-all ${
                    config.callMode === 'hd'
                      ? 'bg-[#1877F2]/10 border-[#1877F2] ring-1 ring-[#1877F2]'
                      : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200 dark:border-[#2A2A30]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                        In-App HD Video/Audio Call
                      </p>
                      {config.callMode === 'hd' && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1877F2] text-white text-[10px] font-bold">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
                      Uses multi-STUN WebRTC servers with 3 auto-reconnect attempts and automatic fallback on weak networks.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSwitchCallMode('fallback')}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 cursor-pointer transition-all ${
                    config.callMode === 'fallback'
                      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-500 ring-1 ring-amber-500'
                      : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200 dark:border-[#2A2A30]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <PhoneCall className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                        Safe Direct Fallback Mode
                      </p>
                      {config.callMode === 'fallback' && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#B0B3B8] mt-0.5">
                      Immediately opens the direct Phone Call &amp; Chat fallback card whenever users tap Audio or Video Call.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
