import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, MapPin, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RestaurantStatusBadge, SourceBadge } from './StatusBadge';

export default function RestaurantCard({ restaurant, selectable = false, selected = false, onToggleSelect }) {
  const { t } = useTranslation();

  return (
    <div
      className={`card-luxury group flex flex-col overflow-hidden hover:border-navy-300 ${
        selected ? 'ring-2 ring-navy-900 border-navy-900' : ''
      }`}
    >
      <div className="relative h-44 overflow-hidden bg-navy-100">
        <img
          src={restaurant.image_url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'}
          alt={restaurant.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/65 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <RestaurantStatusBadge status={restaurant.status} />
        </div>
        {selectable && (
          <label className="absolute right-3 top-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-900 shadow">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect?.(restaurant)}
              className="h-3.5 w-3.5 rounded border-navy-300 text-navy-900 focus:ring-navy-700"
            />
            Compare
          </label>
        )}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <span className="rounded bg-navy-950/75 px-2 py-0.5 text-xs font-semibold tracking-wide backdrop-blur-sm">
            {restaurant.terminal}
          </span>
          {restaurant.rating && (
            <span className="inline-flex items-center gap-1 rounded bg-white/95 px-2 py-0.5 text-xs font-bold text-navy-900 shadow-sm">
              <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
              {restaurant.rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-navy-900">{restaurant.name}</h3>
            <p className="text-xs font-medium text-navy-500">{restaurant.cuisine_type}</p>
          </div>
          {restaurant.min_price != null && (
            <div className="text-right">
              <span className="text-xs text-navy-500">{t('soloBite.fromPrice')}</span>
              <p className="text-base font-bold text-navy-900">{restaurant.min_price}</p>
            </div>
          )}
        </div>

        <p className="mt-2.5 flex items-start gap-1.5 text-xs text-navy-600">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-400" />
          <span className="line-clamp-1">{restaurant.shop_location}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SourceBadge source={restaurant.data_source} />
          <span className="text-[11px] font-medium text-emerald-700">
            {restaurant.available_items_count ?? 0} {t('soloBite.availableItems')}
          </span>
          {restaurant.sold_out_items_count > 0 && (
            <span className="text-[11px] font-medium text-rose-600">
              {restaurant.sold_out_items_count} {t('soloBite.soldOutItems')}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-navy-100 pt-4 mt-4">
          <Link
            to={`/restaurants/${restaurant.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-navy-600"
          >
            {t('common.openRestaurant')}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
          {restaurant.maps_url && (
            <a
              href={restaurant.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-500 hover:text-navy-900"
              title={t('common.viewOnMaps')}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Maps
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
