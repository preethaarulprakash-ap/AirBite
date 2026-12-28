import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Search, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import RestaurantCard from '../components/RestaurantCard';
import { AvailabilityBadge, VegBadge } from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

export default function SoloBitePage() {
  const { t } = useTranslation();
  const { restaurants, loading: globalLoading } = useData();
  const { user } = useAuth();

  const [tab, setTab] = useState('restaurants');
  const [query, setQuery] = useState('');
  const [naturalQuery, setNaturalQuery] = useState('');
  const [extractedFilters, setExtractedFilters] = useState(null);
  const [maxBudget, setMaxBudget] = useState(user?.budget || '');
  const [terminal, setTerminal] = useState('');
  const [vegOnly, setVegOnly] = useState(user?.veg_preference === 'veg');
  const [openOnly, setOpenOnly] = useState(false);

  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [compareData, setCompareData] = useState(null);

  const loadDishes = async () => {
    setItemsLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query) qs.set('query', query);
      if (maxBudget) qs.set('max_price', String(maxBudget));
      if (terminal) qs.set('terminal', terminal);
      if (vegOnly) qs.set('veg_only', 'true');
      const res = await apiRequest(`/api/restaurants/items/search?${qs.toString()}`);
      setItems(res.items || []);
    } catch {
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'dishes') {
      loadDishes();
    }
  }, [tab, maxBudget, terminal, vegOnly]);

  const handleNaturalSearch = async (e) => {
    e.preventDefault();
    if (!naturalQuery.trim()) return;
    setItemsLoading(true);
    setTab('dishes');
    try {
      const res = await apiRequest('/api/restaurants/natural-search', {
        method: 'POST',
        body: { query: naturalQuery, airport: user?.airport || undefined },
      });
      setExtractedFilters(res.extracted_filters);
      setItems(res.items || []);
    } catch {
      setExtractedFilters(null);
    } finally {
      setItemsLoading(false);
    }
  };

  const filteredRestaurants = restaurants.filter((r) => {
    if (openOnly && r.status !== 'open') return false;
    if (terminal && r.terminal !== terminal) return false;
    if (maxBudget && r.min_price != null && r.min_price > Number(maxBudget)) return false;
    if (query) {
      const q = query.toLowerCase();
      const hay = `${r.name} ${r.cuisine_type} ${r.airport} ${r.terminal}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const toggleCompare = (rest) => {
    setCompareIds((prev) => {
      if (prev.includes(rest.name)) return prev.filter((x) => x !== rest.name);
      if (prev.length >= 3) return prev;
      return [...prev, rest.name];
    });
  };

  const runCompare = async () => {
    if (compareIds.length < 2) return;
    const res = await apiRequest(`/api/restaurants/compare?names=${encodeURIComponent(compareIds.join(','))}`);
    setCompareData(res.compared || []);
  };

  const clearFilters = () => {
    setQuery('');
    setNaturalQuery('');
    setExtractedFilters(null);
    setMaxBudget('');
    setTerminal('');
    setVegOnly(false);
    setOpenOnly(false);
  };

  if (globalLoading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-navy-900">{t('soloBite.title')}</h1>
        <p className="mt-1.5 text-sm text-navy-600">{t('soloBite.subtitle')}</p>
      </div>

      {/* Natural Language Search Bar */}
      <form
        onSubmit={handleNaturalSearch}
        className="mb-6 flex flex-col gap-2 rounded-2xl border border-navy-200 bg-white p-2.5 shadow-luxury sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5 px-2">
          <Sparkles className="h-5 w-5 shrink-0 text-gold-500" />
          <input
            type="text"
            value={naturalQuery}
            onChange={(e) => setNaturalQuery(e.target.value)}
            placeholder={t('soloBite.naturalPlaceholder')}
            className="w-full bg-transparent py-2 text-sm text-navy-900 placeholder:text-navy-400 focus:outline-none"
          />
        </div>
        <button type="submit" className="btn-primary shrink-0">
          <Search className="h-4 w-4" />
          {t('soloBite.naturalBtn')}
        </button>
      </form>

      {extractedFilters && (
        <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-navy-100 bg-navy-50 px-4 py-2.5 text-xs text-navy-700">
          <span className="font-bold text-navy-900">{t('soloBite.extractedBadge')}:</span>
          {extractedFilters.budget && <span className="rounded bg-white px-2 py-0.5 font-semibold shadow-sm">≤ ₹{extractedFilters.budget}</span>}
          {extractedFilters.terminal && <span className="rounded bg-white px-2 py-0.5 font-semibold shadow-sm">{extractedFilters.terminal}</span>}
          {extractedFilters.veg_only && <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">{t('common.veg')}</span>}
          {extractedFilters.dietary && <span className="rounded bg-white px-2 py-0.5 font-semibold shadow-sm">{extractedFilters.dietary}</span>}
          {extractedFilters.max_prep_minutes && <span className="rounded bg-white px-2 py-0.5 font-semibold shadow-sm">≤ {extractedFilters.max_prep_minutes}m</span>}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="mb-6 grid gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('common.search')}
          className="input-luxury"
        />
        <input
          type="number"
          min={50}
          value={maxBudget}
          onChange={(e) => setMaxBudget(e.target.value)}
          placeholder={t('soloBite.maxBudget')}
          className="input-luxury"
        />
        <select value={terminal} onChange={(e) => setTerminal(e.target.value)} className="input-luxury">
          <option value="">{t('soloBite.terminalFilter')}: {t('common.all')}</option>
          <option value="T1">T1</option>
          <option value="T2">T2</option>
          <option value="T3">T3</option>
          <option value="T4">T4</option>
        </select>
        <div className="flex items-center gap-4 px-1">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-navy-800">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} className="rounded border-navy-300 text-navy-900" />
            {t('soloBite.vegOnly')}
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-navy-800">
            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="rounded border-navy-300 text-navy-900" />
            {t('soloBite.availableOnly')}
          </label>
        </div>
        <button type="button" onClick={clearFilters} className="btn-secondary text-xs">
          {t('common.clearFilters')}
        </button>
      </div>

      {/* Tabs + Compare Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl bg-navy-100 p-1">
          <button
            type="button"
            onClick={() => setTab('restaurants')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'restaurants' ? 'bg-navy-900 text-white shadow-sm' : 'text-navy-700 hover:text-navy-900'
            }`}
          >
            {t('soloBite.restaurantsTab')} ({filteredRestaurants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('dishes')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'dishes' ? 'bg-navy-900 text-white shadow-sm' : 'text-navy-700 hover:text-navy-900'
            }`}
          >
            {t('soloBite.dishesTab')}
          </button>
        </div>

        {tab === 'restaurants' && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-navy-500">{t('soloBite.compareHint')}</span>
            {compareIds.length >= 2 && (
              <button type="button" onClick={runCompare} className="btn-primary py-1.5 text-xs">
                {t('soloBite.compareBtn')} ({compareIds.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Comparison Matrix */}
      {compareData && (
        <div className="mb-8 rounded-2xl border border-navy-200 bg-white p-6 shadow-luxury">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-navy-900">{t('soloBite.compareTitle')}</h2>
            <button onClick={() => setCompareData(null)} className="rounded-lg p-1 text-navy-500 hover:bg-navy-50">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {compareData.map((r) => (
              <div key={r.id} className="rounded-xl border border-navy-100 bg-navy-50/50 p-4">
                <h3 className="text-base font-bold text-navy-900">{r.name}</h3>
                <p className="text-xs text-navy-500">{r.terminal} · {r.cuisine_type}</p>
                <p className="mt-2 text-lg font-bold text-navy-900">
                  ₹{r.min_price} – ₹{r.max_price}
                </p>
                <ul className="mt-3 space-y-1 text-xs text-navy-700">
                  {r.cheapest_items.map((c, idx) => (
                    <li key={idx} className="flex justify-between">
                      <span className="truncate pr-2">{c.name}</span>
                      <span className="font-bold">₹{c.price}</span>
                    </li>
                  ))}
                </ul>
                <Link to={r.app_link} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy-900 underline">
                  {t('common.openRestaurant')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {tab === 'restaurants' ? (
        filteredRestaurants.length === 0 ? (
          <div className="card-luxury p-12 text-center text-sm text-navy-500">{t('common.noResults')}</div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRestaurants.map((r) => (
              <RestaurantCard
                key={r.id}
                restaurant={r}
                selectable
                selected={compareIds.includes(r.name)}
                onToggleSelect={toggleCompare}
              />
            ))}
          </div>
        )
      ) : itemsLoading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <div className="card-luxury p-12 text-center text-sm text-navy-500">{t('common.noResults')}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="card-luxury flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <VegBadge isVeg={item.is_veg} />
                      <AvailabilityBadge status={item.availability} />
                    </div>
                    <h3 className="mt-2 text-base font-bold text-navy-900">{item.name}</h3>
                    <p className="text-xs font-semibold text-navy-500">
                      {item.restaurant_name} · {item.terminal}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-navy-900 px-2.5 py-1 text-sm font-bold text-white">
                    ₹{item.price}
                  </span>
                </div>
                {item.description && (
                  <p className="mt-2 text-xs leading-relaxed text-navy-600 line-clamp-2">{item.description}</p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-navy-100 pt-3 text-xs">
                <span className="inline-flex items-center gap-1 text-navy-500">
                  <Clock className="h-3.5 w-3.5" />
                  {item.prep_time_minutes || 10} {t('common.minutes')}
                </span>
                <Link to={item.app_link} className="inline-flex items-center gap-1 font-bold text-navy-900 hover:underline">
                  <MapPin className="h-3.5 w-3.5" />
                  {t('common.openRestaurant')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
