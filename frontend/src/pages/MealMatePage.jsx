import { useEffect, useState } from 'react';
import {
  Check,
  Flag,
  Languages,
  MessageSquare,
  Send,
  Shield,
  ShieldBan,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function MealMatePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState('discover');
  const [profile, setProfile] = useState({
    bio: '',
    budget: user?.budget || 350,
    veg_preference: user?.veg_preference || 'all',
    preferred_cuisines: user?.preferred_cuisines || ['South Indian'],
    preferred_language: user?.preferred_language || 'en',
    airport: user?.airport || 'MAA - Chennai International Airport',
    terminal: user?.terminal || 'T1',
    available_time: 'Next 45 minutes',
    is_active: true,
    show_terminal_only: true,
  });
  const [candidates, setCandidates] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [translatedMap, setTranslatedMap] = useState({});
  const [msgText, setMsgText] = useState('');
  const [notice, setNotice] = useState('');

  const loadAll = async () => {
    try {
      const [pRes, cRes, rRes, mRes] = await Promise.all([
        apiRequest('/api/meal-mate/profile'),
        apiRequest('/api/meal-mate/candidates'),
        apiRequest('/api/meal-mate/requests'),
        apiRequest('/api/meal-mate/matches'),
      ]);
      if (pRes.profile) setProfile((prev) => ({ ...prev, ...pRes.profile }));
      setCandidates(cRes.candidates || []);
      setRequests(rRes);
      setMatches(mRes.matches || []);
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const loadMessages = async (matchId) => {
    const res = await apiRequest(`/api/meal-mate/matches/${matchId}/messages`);
    setMessages(res.messages || []);
  };

  const openChat = async (match) => {
    setActiveMatch(match);
    await loadMessages(match.id);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    await apiRequest('/api/meal-mate/profile', {
      method: 'PUT',
      body: { ...profile, budget: Number(profile.budget) || 350 },
    });
    setNotice(t('common.saved'));
    loadAll();
    setTimeout(() => setNotice(''), 2500);
  };

  const sendRequest = async (targetUserId) => {
    try {
      await apiRequest('/api/meal-mate/requests', {
        method: 'POST',
        body: { target_user_id: targetUserId, message: 'Would love to grab a bite before boarding!' },
      });
      setNotice('Request sent!');
      loadAll();
      setTimeout(() => setNotice(''), 2500);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const respondRequest = async (requestId, action) => {
    await apiRequest(`/api/meal-mate/requests/${requestId}/respond`, {
      method: 'POST',
      body: { action },
    });
    loadAll();
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !activeMatch) return;
    await apiRequest(`/api/meal-mate/matches/${activeMatch.id}/messages`, {
      method: 'POST',
      body: { text: msgText },
    });
    setMsgText('');
    await loadMessages(activeMatch.id);
  };

  const handleTranslate = async (msg) => {
    const res = await apiRequest('/api/meal-mate/translate', {
      method: 'POST',
      body: { text: msg.text, target_language: i18n.language || 'en' },
    });
    setTranslatedMap((prev) => ({ ...prev, [msg.id]: res.translated_text }));
  };

  const handleSafety = async (targetUserId, action) => {
    await apiRequest('/api/meal-mate/safety', {
      method: 'POST',
      body: { target_user_id: targetUserId, action, reason: 'User safety action' },
    });
    setActiveMatch(null);
    loadAll();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900">{t('mealMate.title')}</h1>
          <p className="mt-1.5 text-sm text-navy-600">{t('mealMate.subtitle')}</p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-medium text-navy-700">
          <Shield className="h-3.5 w-3.5 text-navy-900" />
          {t('mealMate.privacyNote')}
        </div>
      </div>

      {notice && (
        <div className="mb-4 rounded-lg border border-navy-200 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 inline-flex flex-wrap gap-1 rounded-xl bg-navy-100 p-1">
        {[
          { id: 'discover', label: t('mealMate.discoverTab'), count: candidates.length },
          { id: 'requests', label: t('mealMate.requestsTab'), count: requests.incoming.length },
          { id: 'matches', label: t('mealMate.matchesTab'), count: matches.length },
          { id: 'profile', label: t('mealMate.profileTab') },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === item.id ? 'bg-navy-900 text-white shadow-sm' : 'text-navy-700 hover:text-navy-900'
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[11px]">{item.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Discover */}
      {tab === 'discover' && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c) => (
            <div key={c.user_id} className="card-luxury flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-navy-900">{c.display_name}</h3>
                    <p className="text-xs font-medium text-navy-500">
                      {c.terminal} · ₹{c.budget} · {c.preferred_language.toUpperCase()}
                    </p>
                  </div>
                  <span className="rounded-full bg-navy-900 px-2.5 py-1 text-xs font-bold text-gold-400">
                    {c.compatibility_score}% {t('mealMate.compatibility')}
                  </span>
                </div>
                {c.bio && <p className="mt-3 text-xs leading-relaxed text-navy-600">{c.bio}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.match_reasons.map((r, i) => (
                    <span key={i} className="rounded-md bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-700">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-navy-100 pt-4">
                <button type="button" onClick={() => sendRequest(c.user_id)} className="btn-primary flex-1 py-2 text-xs">
                  <UserPlus className="h-3.5 w-3.5" />
                  {t('mealMate.sendRequest')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSafety(c.user_id, 'block')}
                  className="rounded-lg border border-navy-200 p-2 text-navy-500 hover:border-rose-300 hover:text-rose-600"
                  title={t('mealMate.block')}
                >
                  <ShieldBan className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Requests */}
      {tab === 'requests' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card-luxury p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-navy-700">{t('mealMate.incoming')}</h3>
            {requests.incoming.length === 0 ? (
              <p className="mt-4 text-xs text-navy-500">{t('mealMate.noRequests')}</p>
            ) : (
              <div className="mt-4 space-y-3">
                {requests.incoming.map((r) => (
                  <div key={r.id} className="rounded-xl border border-navy-100 bg-navy-50/50 p-3.5">
                    <p className="text-sm font-bold text-navy-900">{r.from_display_name}</p>
                    {r.message && <p className="mt-1 text-xs text-navy-600">{r.message}</p>}
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => respondRequest(r.id, 'accept')} className="btn-primary py-1.5 text-xs">
                        <Check className="h-3.5 w-3.5" />
                        {t('mealMate.accept')}
                      </button>
                      <button onClick={() => respondRequest(r.id, 'reject')} className="btn-secondary py-1.5 text-xs">
                        <X className="h-3.5 w-3.5" />
                        {t('mealMate.reject')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card-luxury p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-navy-700">{t('mealMate.outgoing')}</h3>
            {requests.outgoing.length === 0 ? (
              <p className="mt-4 text-xs text-navy-500">{t('mealMate.noRequests')}</p>
            ) : (
              <div className="mt-4 space-y-3">
                {requests.outgoing.map((r) => (
                  <div key={r.id} className="rounded-xl border border-navy-100 bg-navy-50/50 p-3.5 text-xs">
                    <p className="font-bold text-navy-900">{r.to_display_name}</p>
                    <p className="mt-1 text-navy-500">Pending mutual consent</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Matches & Chat */}
      {tab === 'matches' && (
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card-luxury p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-600">
              <Users className="h-4 w-4" />
              {t('mealMate.matchesTab')}
            </h3>
            {matches.length === 0 ? (
              <p className="text-xs text-navy-500">{t('mealMate.noMatches')}</p>
            ) : (
              <div className="space-y-2">
                {matches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openChat(m)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      activeMatch?.id === m.id
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-navy-100 bg-navy-50 text-navy-900 hover:border-navy-300'
                    }`}
                  >
                    <p className="text-sm font-bold">{m.partner_name}</p>
                    <p className={`text-[11px] ${activeMatch?.id === m.id ? 'text-navy-200' : 'text-navy-500'}`}>
                      {m.partner_terminal} · {m.partner_language.toUpperCase()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card-luxury flex h-[440px] flex-col overflow-hidden md:col-span-2">
            {!activeMatch ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-navy-500">
                <MessageSquare className="mb-2 h-7 w-7 text-navy-300" />
                {t('mealMate.noMatches')}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-navy-100 bg-navy-900 px-4 py-3 text-white">
                  <div>
                    <p className="text-sm font-bold">{activeMatch.partner_name}</p>
                    <p className="text-[11px] text-navy-200">{activeMatch.partner_terminal}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSafety(activeMatch.partner_id, 'report')}
                      className="rounded p-1.5 text-navy-200 hover:bg-white/10 hover:text-white"
                      title={t('mealMate.report')}
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleSafety(activeMatch.partner_id, 'block')}
                      className="rounded p-1.5 text-navy-200 hover:bg-white/10 hover:text-rose-300"
                      title={t('mealMate.block')}
                    >
                      <ShieldBan className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.map((msg) => {
                    const isMine = msg.sender_id === user?.id;
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                            isMine ? 'bg-navy-900 text-white' : 'border border-navy-100 bg-navy-50 text-navy-900'
                          }`}
                        >
                          <p>{msg.text}</p>
                          {translatedMap[msg.id] && (
                            <p className="mt-1 border-t border-current/20 pt-1 text-xs opacity-90">
                              {translatedMap[msg.id]}
                            </p>
                          )}
                        </div>
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => handleTranslate(msg)}
                            className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-navy-500 hover:text-navy-900"
                          >
                            <Languages className="h-3 w-3" />
                            {t('mealMate.translate')}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <form onSubmit={sendMessage} className="flex gap-2 border-t border-navy-100 p-3">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={t('mealMate.typeMessage')}
                    className="input-luxury"
                  />
                  <button type="submit" className="btn-primary shrink-0 px-4">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* My Meal Mate Profile */}
      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="card-luxury max-w-2xl space-y-4 p-6">
          <div>
            <label className="label-luxury">{t('mealMate.bio')}</label>
            <textarea
              rows={2}
              className="input-luxury"
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-luxury">{t('auth.budget')}</label>
              <input
                type="number"
                className="input-luxury"
                value={profile.budget}
                onChange={(e) => setProfile({ ...profile, budget: e.target.value })}
              />
            </div>
            <div>
              <label className="label-luxury">{t('auth.terminal')}</label>
              <input
                type="text"
                className="input-luxury"
                value={profile.terminal}
                onChange={(e) => setProfile({ ...profile, terminal: e.target.value })}
              />
            </div>
            <div>
              <label className="label-luxury">{t('mealMate.availableTime')}</label>
              <input
                type="text"
                className="input-luxury"
                value={profile.available_time}
                onChange={(e) => setProfile({ ...profile, available_time: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            {t('mealMate.saveProfile')}
          </button>
        </form>
      )}
    </div>
  );
}
