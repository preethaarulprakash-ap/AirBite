import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import VoiceButton from './VoiceButton';
import { VegBadge } from './StatusBadge';

/**
 * STRICTLY rendered ONLY for authenticated passengers.
 * Logged-out visitors and restaurant owners never see this widget, its input, or its microphone.
 */
export default function AiChatWidget() {
  const { t, i18n } = useTranslation();
  const { user, isPassenger } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiMode, setAiMode] = useState(null);
  const [micNote, setMicNote] = useState({ text: '', kind: 'idle' });
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (isPassenger && messages.length === 0) {
      setMessages([{ role: 'assistant', text: t('ai.welcome'), recommendations: [] }]);
    }
  }, [isPassenger, t]);

  useEffect(() => {
    if (open && isPassenger && !aiMode) {
      apiRequest('/api/ai/status')
        .then((res) => setAiMode(res.mode))
        .catch(() => setAiMode('demo_rule_based_fallback'));
    }
  }, [open, isPassenger, aiMode]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Hard guard: completely hidden unless logged in as a passenger
  if (!isPassenger || !user) {
    return null;
  }

  const suggestions = t('ai.suggestions', { returnObjects: true }) || [];

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    setInput('');
    setMicNote({ text: '', kind: 'idle' });
    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    setLoading(true);

    try {
      const res = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: {
          message: query,
          language: i18n.language || user.preferred_language || 'en',
          conversation_history: history,
        },
      });
      setAiMode(res.mode);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          recommendations: res.recommendations || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || t('common.errorGeneric'),
          recommendations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full border border-gold-400/50 bg-navy-900 px-5 py-3.5 text-sm font-semibold text-white shadow-luxury-lg transition hover:bg-navy-800"
        >
          <Sparkles className="h-4 w-4 text-gold-400 transition group-hover:rotate-12" />
          <span>{t('ai.title')}</span>
        </button>
      ) : (
        <div className="flex h-[580px] max-h-[82vh] w-[390px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-luxury-lg">
          {/* Header */}
          <div className="flex items-center justify-between bg-navy-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-400/40 bg-white/10">
                <Sparkles className="h-4 w-4 text-gold-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">{t('ai.title')}</h3>
                <p className="text-[11px] text-navy-200">{t('ai.subtitle')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-navy-200 transition hover:bg-white/10 hover:text-white"
              aria-label="Close AI Assistant"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mode banner */}
          <div className="border-b border-navy-100 bg-navy-50 px-3.5 py-1.5 text-[11px] font-medium text-navy-600">
            {aiMode === 'live' ? t('ai.liveBadge') : t('ai.demoBadge')}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-navy-900 text-white'
                      : 'rounded-bl-sm border border-navy-100 bg-navy-50 text-navy-900'
                  }`}
                >
                  {m.text.replace(/\*\*/g, '')}
                </div>

                {/* Structured Restaurant Recommendation Cards with real links */}
                {m.recommendations && m.recommendations.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {m.recommendations.map((rec, rIdx) => (
                      <div
                        key={rIdx}
                        className="rounded-xl border border-navy-150 bg-white p-3 shadow-sm transition hover:border-navy-300"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-navy-500">
                              {rec.restaurant_name} · {rec.terminal}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-navy-900">{rec.item_name}</p>
                          </div>
                          <span className="shrink-0 rounded-md bg-navy-900 px-2 py-0.5 text-xs font-bold text-white">
                            ₹{rec.price}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <VegBadge isVeg={rec.is_veg} />
                          <span className="text-[11px] text-navy-500 line-clamp-1">{rec.reason}</span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {rec.app_link && (
                            <Link
                              to={rec.app_link}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 rounded-md bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-900 transition hover:bg-navy-100"
                            >
                              {t('common.openRestaurant')}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          {rec.maps_url ? (
                            <a
                              href={rec.maps_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2.5 py-1 text-xs font-semibold text-navy-700 transition hover:bg-navy-50"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              {t('common.viewOnMaps')}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-navy-500">
                              <MapPin className="h-3 w-3" />
                              {rec.shop_location || rec.terminal}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs font-medium text-navy-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('common.loading')}
              </div>
            )}

            {/* Suggestion chips */}
            {messages.length <= 1 && Array.isArray(suggestions) && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {suggestions.map((chip, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(chip)}
                    className="rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-left text-xs font-medium text-navy-800 transition hover:border-navy-900 hover:bg-navy-900 hover:text-white"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Mic status message */}
          {micNote.text && (
            <div
              className={`border-t px-3.5 py-1.5 text-[11px] font-medium ${
                micNote.kind === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : micNote.kind === 'listening'
                  ? 'border-navy-200 bg-navy-100 text-navy-900'
                  : 'border-navy-100 bg-navy-50 text-navy-600'
              }`}
            >
              {micNote.text}
            </div>
          )}

          {/* Input Bar with REAL Voice Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-navy-100 bg-white p-3"
          >
            <VoiceButton
              language={i18n.language || user.preferred_language || 'en'}
              onTranscript={(text) => setInput(text)}
              onStatusMessage={(text, kind) => setMicNote({ text, kind })}
            />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('ai.placeholder')}
              className="flex-1 rounded-lg border border-navy-200 bg-navy-50/60 px-3 py-2 text-sm text-navy-900 placeholder:text-navy-400 focus:border-navy-700 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white transition hover:bg-navy-800 disabled:opacity-50"
              aria-label={t('ai.send')}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
