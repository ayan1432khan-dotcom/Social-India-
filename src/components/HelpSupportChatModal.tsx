import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Headphones,
  ImagePlus,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { SupportTicket, User } from '../types';
import { compressImageToDataUrl } from '../utils/mediaPersistence';
import { uploadMediaToBackend } from '../utils/mediaUpload';
import {
  HELP_QUICK_TOPICS,
  generateHelpAssistantReply,
} from '../utils/helpAssistant';

interface HelpChatBubble {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  time: string;
  suggestAdminEscalation?: boolean;
}

interface HelpSupportChatModalProps {
  isOpen: boolean;
  user: User;
  userTickets: SupportTicket[];
  onClose: () => void;
  onRefreshTickets: () => Promise<void>;
  onCreateTicket: (input: {
    topic: string;
    message: string;
    screenshotUrl?: string;
  }) => Promise<SupportTicket>;
  onReplyTicket: (ticketId: string, text: string) => Promise<void>;
  onShowToast?: (msg: string) => void;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTicketTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HelpSupportChatModal({
  isOpen,
  user,
  userTickets,
  onClose,
  onRefreshTickets,
  onCreateTicket,
  onReplyTicket,
  onShowToast,
}: HelpSupportChatModalProps) {
  const { language } = useLanguage();
  const [activeView, setActiveView] = useState<'chat' | 'tickets'>('chat');
  const [messages, setMessages] = useState<HelpChatBubble[]>(() => [
    {
      id: 'welcome-1',
      sender: 'assistant',
      time: nowTimeLabel(),
      text:
        language === 'hi'
          ? `नमस्ते ${user.name}! मैं Social India का 24/7 Help Assistant हूँ। नीचे कोई विषय चुनें या हिंदी, Hinglish या English में अपना सवाल पूछें।`
          : `Namaste ${user.name}! Welcome to Social India 24/7 Help & Support. Tap a topic below or ask any question in English, Hindi, or Hinglish.`,
    },
  ]);
  const [draft, setDraft] = useState('');
  const [isDirectAdminOpen, setIsDirectAdminOpen] = useState(false);
  const [ticketTopic, setTicketTopic] = useState('Bug / App Support');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketScreenshot, setTicketScreenshot] = useState<string | undefined>(
    undefined
  );
  const [isUploadingShot, setIsUploadingShot] = useState(false);
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketFollowUpDrafts, setTicketFollowUpDrafts] = useState<
    Record<string, string>
  >({});

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const unreadAdminRepliesCount = useMemo(
    () =>
      userTickets.filter(
        (t) =>
          t.status === 'replied' &&
          t.replies.some((r) => r.senderRole === 'admin')
      ).length,
    [userTickets]
  );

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

  useEffect(() => {
    if (!isOpen || activeView !== 'chat') return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isDirectAdminOpen, isOpen, activeView]);

  if (!isOpen || typeof document === 'undefined') return null;

  const askAssistant = (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (!clean) return;

    const userBubble: HelpChatBubble = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: clean,
      time: nowTimeLabel(),
    };

    const reply = generateHelpAssistantReply(clean, language);
    const botBubble: HelpChatBubble = {
      id: `bot-${Date.now() + 1}`,
      sender: 'assistant',
      text: reply.text,
      time: nowTimeLabel(),
      suggestAdminEscalation: reply.suggestAdminEscalation,
    };

    setMessages((prev) => [...prev, userBubble, botBubble]);
    setDraft('');
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    askAssistant(draft);
  };

  const openAdminTicketComposer = (prefillTopic?: string) => {
    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.sender === 'user')?.text;
    if (prefillTopic) {
      setTicketTopic(prefillTopic);
    }
    if (!ticketMessage.trim() && lastUserMessage) {
      setTicketMessage(lastUserMessage);
    }
    setIsDirectAdminOpen(true);
    setActiveView('chat');
  };

  const handleScreenshotChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingShot(true);
    try {
      const uploaded = await uploadMediaToBackend(file, 'image');
      setTicketScreenshot(uploaded.url);
    } catch {
      try {
        const compressed = await compressImageToDataUrl(file, 960, 0.78);
        setTicketScreenshot(compressed.dataUrl);
      } catch {
        onShowToast?.('Could not attach image. Please try a smaller photo.');
      }
    } finally {
      setIsUploadingShot(false);
    }
  };

  const handleSendAdminTicket = async (e: FormEvent) => {
    e.preventDefault();
    const cleanMsg = ticketMessage.trim();
    if (!cleanMsg || isSubmittingTicket) return;

    setIsSubmittingTicket(true);
    try {
      const created = await onCreateTicket({
        topic: ticketTopic.trim() || 'General Support',
        message: cleanMsg,
        screenshotUrl: ticketScreenshot,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          time: nowTimeLabel(),
          text: `Ticket #${created.id.slice(-6)} sent directly to Admin (Faiyazul Ali). You will see replies under "My Tickets".`,
        },
      ]);

      setTicketMessage('');
      setTicketScreenshot(undefined);
      setIsDirectAdminOpen(false);
      onShowToast?.('Support ticket sent to Admin ✓');
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const handleSendTicketFollowUp = async (ticketId: string) => {
    const text = (ticketFollowUpDrafts[ticketId] ?? '').trim();
    if (!text) return;
    setTicketFollowUpDrafts((prev) => ({ ...prev, [ticketId]: '' }));
    await onReplyTicket(ticketId, text);
    onShowToast?.('Follow-up sent to Admin ✓');
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Help & Support Chat"
      className="fixed inset-0 z-[10020] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        aria-hidden="true"
        data-overlay-backdrop="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full sm:max-w-xl h-[90vh] sm:h-[82vh] max-h-[760px] bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#1877F2] via-indigo-600 to-purple-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold truncate">
                Help &amp; Support Chat
              </h2>
              <p className="text-[11px] text-white/85 truncate">
                24/7 Social India Assistant · Hindi, Hinglish &amp; English
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help & Support Chat"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs: 24/7 Assistant Chat | My Tickets */}
        <div className="px-3 py-2 border-b border-slate-200 dark:border-[#242429] bg-slate-50 dark:bg-[#09090B] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('chat')}
            className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeView === 'chat'
                ? 'bg-[#1877F2] text-white shadow-sm'
                : 'bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] border border-slate-200 dark:border-[#2A2A30]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Help Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('tickets')}
            className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeView === 'tickets'
                ? 'bg-[#1877F2] text-white shadow-sm'
                : 'bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] border border-slate-200 dark:border-[#2A2A30]'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>My Tickets ({userTickets.length})</span>
            {unreadAdminRepliesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] leading-none font-extrabold">
                {unreadAdminRepliesCount}
              </span>
            )}
          </button>
        </div>

        {activeView === 'chat' ? (
          <>
            {/* Quick One-Tap Topic Pills */}
            <div className="px-3 py-2 border-b border-slate-100 dark:border-[#242429] bg-white dark:bg-[#111113] flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
              {HELP_QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => askAssistant(topic.prompt)}
                  className="min-h-[30px] px-3 py-1 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-[#1877F2]/12 hover:text-[#1877F2] dark:hover:text-[#60A5FA] border border-slate-200/80 dark:border-[#2A2A30] text-[11px] font-semibold text-slate-700 dark:text-[#E4E6EB] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {topic.label}
                </button>
              ))}
            </div>

            {/* Messages Thread */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3 bg-[#F4F6F9] dark:bg-[#09090B]">
              {messages.map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div
                      key={msg.id}
                      className="mx-auto max-w-md rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 px-3.5 py-2.5 text-center space-y-1"
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Sent to Admin</span>
                      </div>
                      <p className="text-xs text-emerald-800 dark:text-emerald-200">
                        {msg.text}
                      </p>
                    </div>
                  );
                }

                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                        isUser
                          ? 'bg-[#1877F2] text-white rounded-br-md'
                          : 'bg-white dark:bg-[#161619] text-slate-800 dark:text-[#E4E6EB] border border-slate-200/80 dark:border-[#242429] rounded-bl-md'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center gap-1.5 mb-1 text-[11px] font-bold text-[#1877F2] dark:text-[#60A5FA]">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Social India Help Assistant</span>
                        </div>
                      )}
                      <p>{msg.text}</p>
                      {msg.suggestAdminEscalation && (
                        <button
                          type="button"
                          onClick={() => openAdminTicketComposer('Bug Report')}
                          className="mt-2.5 w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <span>📩 Message Admin Directly</span>
                        </button>
                      )}
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-slate-400">
                      {msg.time}
                    </span>
                  </div>
                );
              })}

              {/* Direct Admin Ticket Composer Drawer */}
              {isDirectAdminOpen && (
                <form
                  onSubmit={handleSendAdminTicket}
                  className="rounded-2xl bg-white dark:bg-[#161619] border-2 border-[#1877F2]/40 p-3.5 space-y-2.5 shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#1877F2]" />
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB]">
                        Message Admin Directly (Faiyazul Ali)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDirectAdminOpen(false)}
                      aria-label="Close ticket composer"
                      className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-[#242429] text-slate-500 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={ticketTopic}
                    onChange={(e) => setTicketTopic(e.target.value)}
                    placeholder="Topic (e.g. Call Issue, Bug Report, Account Help)"
                    className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] text-xs text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:border-[#1877F2]"
                  />

                  <textarea
                    rows={3}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Describe your issue or feedback in English, Hindi, or Hinglish..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:border-[#1877F2] resize-none"
                  />

                  {ticketScreenshot && (
                    <div className="relative inline-block">
                      <img
                        src={ticketScreenshot}
                        alt="Attached screenshot"
                        className="h-20 w-auto rounded-xl border border-slate-200 dark:border-[#2A2A30] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setTicketScreenshot(undefined)}
                        aria-label="Remove screenshot"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isUploadingShot}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isUploadingShot ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-[#1877F2]" />
                      )}
                      <span>Optional Screenshot</span>
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmittingTicket || !ticketMessage.trim()}
                      className="min-h-[38px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55"
                    >
                      {isSubmittingTicket ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Send to Admin</span>
                    </button>
                  </div>
                </form>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Bottom Action Bar + Free-Text Chat Input */}
            <div className="p-3 border-t border-slate-200 dark:border-[#242429] bg-white dark:bg-[#111113] space-y-2 shrink-0">
              {!isDirectAdminOpen && (
                <button
                  type="button"
                  onClick={() => openAdminTicketComposer()}
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 border border-amber-200/90 dark:border-amber-800/70 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>📩 Message Admin Directly</span>
                </button>
              )}

              <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Ask in English, Hindi, or Hinglish..."
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#2A2A30] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#8A8D91] focus:outline-none focus:border-[#1877F2]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Send help question"
                  className="w-10 h-10 rounded-full btn-royal-glow flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          /* User's Submitted Support Tickets & Admin Replies */
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-[#F4F6F9] dark:bg-[#09090B]">
            {userTickets.length === 0 ? (
              <div className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-6 text-center space-y-2.5 my-6">
                <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  No support tickets yet
                </p>
                <p className="text-xs text-slate-500 dark:text-[#B0B3B8]">
                  Need direct human help? Send a message with an optional screenshot to the Social India Admin.
                </p>
                <button
                  type="button"
                  onClick={() => openAdminTicketComposer()}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>📩 Message Admin Directly</span>
                </button>
              </div>
            ) : (
              userTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white dark:bg-[#161619] border border-slate-200 dark:border-[#242429] rounded-2xl p-3.5 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#E4E6EB] truncate">
                        {ticket.topic}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8]">
                        #{ticket.id.slice(-6)} · {formatTicketTime(ticket.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                        ticket.status === 'resolved'
                          ? 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300'
                          : ticket.status === 'replied'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      {ticket.status === 'replied'
                        ? 'Admin Replied'
                        : ticket.status === 'resolved'
                        ? 'Resolved'
                        : 'Pending'}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-800 dark:text-[#E4E6EB] whitespace-pre-line">
                    {ticket.message}
                  </p>

                  {ticket.screenshotUrl && (
                    <img
                      src={ticket.screenshotUrl}
                      alt="Ticket attachment"
                      className="max-h-36 w-auto rounded-xl border border-slate-200 dark:border-[#2A2A30] object-cover"
                    />
                  )}

                  {ticket.replies.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-[#242429] space-y-2">
                      {ticket.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-xl px-3 py-2 text-xs ${
                            rep.senderRole === 'admin'
                              ? 'bg-[#1877F2]/10 border border-[#1877F2]/25 text-slate-900 dark:text-[#E4E6EB]'
                              : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-800 dark:text-[#E4E6EB]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-bold text-[#1877F2] dark:text-[#60A5FA]">
                              {rep.senderName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatTicketTime(rep.createdAt)}
                            </span>
                          </div>
                          <p className="whitespace-pre-line">{rep.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {ticket.status !== 'resolved' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSendTicketFollowUp(ticket.id);
                      }}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={ticketFollowUpDrafts[ticket.id] ?? ''}
                        onChange={(e) =>
                          setTicketFollowUpDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value,
                          }))
                        }
                        placeholder="Write a follow-up to Admin..."
                        className="flex-1 min-w-0 min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#2A2A30] text-xs text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:border-[#1877F2]"
                      />
                      <button
                        type="submit"
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        Send
                      </button>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleScreenshotChange(e)}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
    </div>,
    document.body
  );
}
