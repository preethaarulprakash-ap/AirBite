import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  History,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../services/api';
import { useData } from '../context/DataContext';
import LoadingState from '../components/LoadingState';
import {
  AvailabilityBadge,
  RestaurantStatusBadge,
  SourceBadge,
  VegBadge,
} from '../components/StatusBadge';

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { lastEvent } = useData();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      const res = await apiRequest(`/api/restaurants/${id}`);
      setRestaurant(res.restaurant);
      setError('');
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Real-time refresh without page reload when owner updates this restaurant
  useEffect(() => {
    if (lastEvent?.payload?.restaurant_id === id) {
      fetchDetail();
    }
  }, [lastEvent, id, fetchDetail]);

  if (loading) return <LoadingState />;
  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-rose-700">{error || t('common.noResults')}</p>
        <Link to="/solo-bite" className="btn-secondary mt-4">
          {t('common.back')}
        </Link>
      </div>
    );
  }

  const items = restaurant.menu_items || [];
  const categories = [...new Set(items.map((i) => i.category))];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/solo-bite" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" />
        {t('common.back')}
      </Link>

      {/* Hero Card */}
      <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-luxury-lg">
        <div className="relative h-56 bg-navy-900 sm:h-64">
          <img
            src={restaurant.image_url}
            alt={restaurant.name}
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/40 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-col justify-between gap-3 text-white sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <RestaurantStatusBadge status={restaurant.status} />
                <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-semibold backdrop-blur-sm">
                  {restaurant.terminal}
                </span>
                {restaurant.rating && (
                  <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-xs font-bold text-navy-900">
                    <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
                    {restaurant.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">{restaurant.name}</h1>
              <p className="mt-1 text-sm text-navy-200">{restaurant.cuisine_type}</p>
            </div>
            {restaurant.maps_url && (
              <a
                href={restaurant.maps_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-navy-900 shadow transition hover:bg-navy-100"
              >
                <MapPin className="h-4 w-4" />
                {t('common.viewOnMaps')}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Metadata Bar */}
        <div className="grid gap-4 border-t border-navy-100 bg-navy-50/60 p-5 text-xs text-navy-700 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
            <div>
              <p className="font-bold text-navy-900">{t('restaurantDetail.directions')}</p>
              <p>{restaurant.shop_location}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
            <div>
              <p className="font-bold text-navy-900">{t('restaurantDetail.openingHours')}</p>
              <p>{restaurant.opening_hours}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
            <div>
              <p className="font-bold text-navy-900">{t('restaurantDetail.contact')}</p>
              <p>{restaurant.contact_phone || '—'}</p>
            </div>
          </div>
          <div>
            <p className="mb-1 font-bold text-navy-900">{t('restaurantDetail.dataSource')}</p>
            <SourceBadge source={restaurant.data_source} />
            {restaurant.last_synced_at && (
              <p className="mt-1 text-[11px] text-navy-500">
                {t('common.lastSynced')}: {new Date(restaurant.last_synced_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-navy-500">{t('restaurantDetail.locationNote')}</p>

      {/* Menu + Price History */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <h2 className="font-display text-2xl font-bold text-navy-900">
            {t('restaurantDetail.menuTitle')} ({items.length})
          </h2>

          {categories.map((cat) => (
            <div key={cat}>
              <h3 className="mb-3 border-b border-navy-200 pb-2 text-sm font-bold uppercase tracking-wider text-navy-700">
                {cat}
              </h3>
              <div className="space-y-3">
                {items
                  .filter((i) => i.category === cat)
                  .map((item) => (
                    <div
                      key={item.id}
                      className={`card-luxury flex items-center gap-4 p-4 ${
                        item.availability === 'sold_out' ? 'opacity-65 bg-slate-50' : ''
                      }`}
                    >
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-lg object-cover bg-navy-100"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <VegBadge isVeg={item.is_veg} />
                          <AvailabilityBadge status={item.availability} />
                        </div>
                        <h4 className="mt-1.5 text-base font-bold text-navy-900">{item.name}</h4>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-navy-600 line-clamp-2">{item.description}</p>
                        )}
                        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-navy-500">
                          <span>{t('restaurantDetail.prepTime')}: {item.prep_time_minutes || 10} {t('common.minutes')}</span>
                          {item.spicy_level === 'spicy' && (
                            <span className="font-semibold text-rose-600">{t('restaurantDetail.spicy')}</span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-lg font-bold text-navy-900">₹{item.price}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar: Recent Price Changes */}
        <div className="space-y-6">
          <div className="card-luxury p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-navy-900">
              <History className="h-4 w-4 text-gold-500" />
              {t('restaurantDetail.priceHistory')}
            </h3>
            <div className="mt-4 space-y-3">
              {(restaurant.price_history || []).length === 0 ? (
                <p className="text-xs text-navy-500">{t('restaurantDetail.noPriceChanges')}</p>
              ) : (
                restaurant.price_history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-navy-100 bg-navy-50/50 p-3 text-xs">
                    <p className="font-bold text-navy-900">{h.item_name}</p>
                    <p className="mt-1 text-navy-600">
                      <span className="line-through text-navy-400">₹{h.old_price}</span> →{' '}
                      <span className="font-bold text-navy-900">₹{h.new_price}</span>
                    </p>
                    <p className="mt-1 text-[10px] text-navy-400">
                      {new Date(h.changed_at).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
