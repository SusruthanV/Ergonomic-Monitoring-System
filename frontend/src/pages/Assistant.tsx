import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Send,
  Trash2,
  Sparkles,
  AlertTriangle,
  Loader2,
  RefreshCw,
  UserRound,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import type { AssistantChatResponse, AssistantMessage } from '../types';

const STORAGE_KEY = 'ergoguard_assistant_chat_v1';

const DEFAULT_PROMPT_KEYS = [
  'assistant.prompt.scores',
  'assistant.prompt.risks',
  'assistant.prompt.exercises',
  'assistant.prompt.eye',
  'assistant.prompt.doctor',
  'assistant.prompt.appointments',
];

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadStoredMessages(): AssistantMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item: any) =>
          item &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string'
      )
      .map((item: any) => ({
        id: typeof item.id === 'string' ? item.id : makeId(),
        role: item.role,
        content: item.content,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        suggestions: Array.isArray(item.suggestions)
          ? item.suggestions.filter((s: any) => typeof s === 'string')
          : undefined,
        language: typeof item.language === 'string' ? item.language : undefined,
      }));
  } catch {
    return [];
  }
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-dark-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${key}`} className="list-disc pl-5 space-y-1 my-1.5">
        {listItems.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      listItems.push(trimmed.slice(2).trim());
      return;
    }
    flushList(index);
    if (!trimmed) {
      blocks.push(<div key={`space-${index}`} className="h-2" />);
      return;
    }
    blocks.push(
      <p key={`line-${index}`} className="leading-relaxed">
        {renderInline(trimmed)}
      </p>
    );
  });
  flushList(lines.length);

  return <div className="text-sm text-dark-200 space-y-0.5">{blocks}</div>;
}

function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <div className="bg-dark-800/40 border border-dark-700/40 rounded-2xl rounded-tl-md px-4 py-3">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-bounce"
              style={{ animationDelay: `${i * 120}ms` }}
            />
          ))}
          <span className="text-xs text-dark-400 ml-1.5">{label}</span>
        </div>
      </div>
    </div>
  );
}

function AssistantAvatar() {
  return (
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-500/20">
      <Bot className="w-4 h-4 text-white" />
    </div>
  );
}

export default function Assistant() {
  const { t, language } = useI18n();
  const [messages, setMessages] = useState<AssistantMessage[]>(loadStoredMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailed, setLastFailed] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const defaultPrompts = DEFAULT_PROMPT_KEYS.map((key) => t(key));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      // ignore storage errors (private mode / quota)
    }
  }, [messages]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const submitToAssistant = async (
    text: string,
    historyBase: AssistantMessage[],
    addUserMessage: boolean
  ) => {
    if (!text || loading) return;
    setError(null);
    setLastFailed(null);
    setLoading(true);
    if (addUserMessage) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: 'user',
          content: text,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
    const requestLanguage = language;
    try {
      const history = historyBase.slice(-10).map(({ role, content }) => ({ role, content }));
      const res = (await api.chatWithAssistant(
        text,
        history,
        requestLanguage
      )) as AssistantChatResponse;
      const reply =
        typeof res?.reply === 'string' && res.reply.trim()
          ? res.reply.trim()
          : t('assistant.emptyReply');
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: 'assistant',
          content: reply,
          createdAt: new Date().toISOString(),
          suggestions: Array.isArray(res?.suggestions) ? res.suggestions : [],
          provider: res?.provider,
          language: requestLanguage,
        },
      ]);
      setProvider(res?.provider === 'ai' ? 'ai' : 'builtin');
    } catch (err: any) {
      setError(err?.message || t('assistant.errorDefault'));
      setLastFailed(text);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || loading) return;
    if (raw === undefined) {
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
    void submitToAssistant(text, messages, true);
  };

  const handleRetry = () => {
    if (!lastFailed || loading) return;
    const last = messages[messages.length - 1];
    const base =
      last && last.role === 'user' && last.content === lastFailed
        ? messages.slice(0, -1)
        : messages;
    void submitToAssistant(lastFailed, base, false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const handleClear = () => {
    if (messages.length === 0) return;
    if (!window.confirm(t('assistant.clearConfirm'))) return;
    setMessages([]);
    setError(null);
    setLastFailed(null);
    setProvider(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.success(t('assistant.cleared'));
    textareaRef.current?.focus();
  };

  const lastMessage = messages[messages.length - 1];
  const followUpSuggestions =
    !loading && lastMessage?.role === 'assistant'
      ? lastMessage.language === language &&
        lastMessage.suggestions &&
        lastMessage.suggestions.length > 0
        ? lastMessage.suggestions
        : defaultPrompts.slice(0, 4)
      : [];

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] max-h-[920px]">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-3 mb-4 flex-shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-primary-500/25 flex-shrink-0">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-dark-50 flex items-center gap-2">
              {t('assistant.title')}
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-500/10 text-primary-300 border border-primary-500/20">
                <Sparkles className="w-2.5 h-2.5" />
                {provider === 'ai'
                  ? t('assistant.badge.ai')
                  : provider === 'builtin'
                    ? t('assistant.badge.builtin')
                    : t('assistant.badge.ready')}
              </span>
            </h1>
            <p className="text-xs text-dark-400 truncate">{t('assistant.subtitle')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClear}
          disabled={messages.length === 0 || loading}
          className="btn-ghost text-xs px-3 py-1.5 gap-1.5 text-dark-400 hover:text-red-300 disabled:opacity-40"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t('assistant.clearChat')}
        </button>
      </motion.div>

      {/* Chat panel */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="glass-ultra rounded-2xl flex flex-col flex-1 min-h-0 overflow-hidden"
      >
        <div
          ref={messagesContainerRef}
          className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 scrollbar-thin"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-fuchsia-500/20 border border-primary-500/20 flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-primary-300" />
              </div>
              <h2 className="text-lg font-bold text-dark-50 mb-2">
                {t('assistant.welcomeTitle')}
              </h2>
              <p className="text-sm text-dark-400 max-w-md mb-6">
                {t('assistant.welcomeDesc')}
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                {defaultPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="px-3.5 py-2 rounded-full text-xs font-medium bg-dark-800/50 border border-dark-700/50 text-dark-200 hover:text-primary-300 hover:border-primary-500/40 transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={clsx(
                      'flex items-start gap-3',
                      isUser ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    {isUser ? (
                      <div
                        className="w-8 h-8 rounded-xl bg-dark-800/70 border border-dark-700/50 flex items-center justify-center flex-shrink-0"
                        aria-label={t('assistant.userAvatar')}
                      >
                        <UserRound className="w-4 h-4 text-dark-300" />
                      </div>
                    ) : (
                      <AssistantAvatar />
                    )}
                    <div
                      className={clsx(
                        'max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3',
                        isUser
                          ? 'bg-gradient-to-br from-primary-500 to-violet-600 text-white rounded-tr-md shadow-lg shadow-primary-500/20'
                          : 'bg-dark-800/40 border border-dark-700/40 rounded-tl-md'
                      )}
                    >
                      {isUser ? (
                        <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                          {message.content}
                        </p>
                      ) : (
                        <FormattedMessage content={message.content} />
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {loading && <TypingIndicator label={t('assistant.thinking')} />}

              {error && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                  </div>
                  <div className="bg-red-500/10 border border-red-500/20 rounded-2xl rounded-tl-md px-4 py-3 max-w-[85%]">
                    <p className="text-xs text-red-300">{error}</p>
                    {lastFailed && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        disabled={loading}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-200 hover:text-white transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        {t('assistant.tryAgain')}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {followUpSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1 pl-11">
                  {followUpSuggestions.map((suggestion, index) => (
                    <button
                      key={`${suggestion}-${index}`}
                      type="button"
                      onClick={() => handleSend(suggestion)}
                      className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-dark-800/50 border border-dark-700/50 text-dark-300 hover:text-primary-300 hover:border-primary-500/40 transition-all"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-dark-700/40 p-3 sm:p-4 bg-white/[0.02] flex-shrink-0"
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={2000}
              placeholder={t('assistant.placeholder')}
              className="input-premium resize-none flex-1 min-h-[46px] max-h-[120px] py-3 leading-relaxed"
              aria-label={t('assistant.inputLabel')}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary h-[46px] px-4 flex-shrink-0"
              aria-label={t('assistant.send')}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{t('assistant.send')}</span>
            </button>
          </div>
          <div className="flex items-center justify-between mt-2 px-1">
            <p className="text-[10px] text-dark-500">{t('assistant.hint')}</p>
            <p className="text-[10px] text-dark-500 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              {t('assistant.emergency')}
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
