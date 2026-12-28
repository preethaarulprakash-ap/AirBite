import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Edit3,
  Plus,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../services/api';
import LoadingState from '../components/LoadingState';
import { AvailabilityBadge, RestaurantStatusBadge, VegBadge } from '../components/StatusBadge';

const EMPTY_ITEM = {
  name: '',
  category: 'Tiffin Classics',
  description: '',
  price: '',
  image_url: '',
  is_veg: true,
  prep_time_minutes: 10,
  availability: 'available',
};

export default function OwnerDashboardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ITEM);
  const [newCategory, setNewCategory] = useState('');
  const [notice, setNotice] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest('/api/owner/dashboard');
      setData(res);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const toggleRestaurantStatus = async () => {
    const next = data.restaurant.status === 'open' ? 'closed' : 'open';
    await apiRequest('/api/owner/restaurant', { method: 'PUT', body: { status: next } });
    await loadDashboard();
    showNotice(`Restaurant marked ${next.toUpperCase()}.`);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      prep_time_minutes: Number(form.prep_time_minutes) || 10,
    };
    if (editingId) {
      await apiRequest(`/api/owner/items/${editingId}`, { method: 'PUT', body: payload });
      showNotice(t('common.saved'));
    } else {
      await apiRequest('/api/owner/items', { method: 'POST', body: payload });
      showNotice('Item added and synced live.');
    }
    setForm(EMPTY_ITEM);
    setEditingId(null);
    await loadDashboard();
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      description: item.description || '',
      price: item.price,
      image_url: item.image_url || '',
      is_veg: item.is_veg,
      prep_time_minutes: item.prep_time_minutes || 10,
      availability: item.availability,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleItemAvailability = async (item) => {
    const next = item.availability === 'available' ? 'sold_out' : 'available';
    await apiRequest(`/api/owner/items/${item.id}`, {
      method: 'PUT',
      body: { availability: next },
    });
    await loadDashboard();
    showNotice(`${item.name} → ${next === 'available' ? 'AVAILABLE' : 'SOLD OUT'}`);
  };

  const handleDelete = async (itemId) => {
    await apiRequest(`/api/owner/items/${itemId}`, { method: 'DELETE' });
    setSelectedIds((prev) => prev.filter((id) => id !== itemId));
    await loadDashboard();
  };

  const handleBulk = async (availability) => {
    if (selectedIds.length === 0) return;
    await apiRequest('/api/owner/items/bulk-availability', {
      method: 'POST',
      body: { item_ids: selectedIds, availability },
    });
    setSelectedIds([]);
    await loadDashboard();
    showNotice(`Updated ${selectedIds.length} item(s).`);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await apiRequest('/api/owner/categories', { method: 'POST', body: { name: newCategory } });
    setNewCategory('');
    await loadDashboard();
  };

  const handleScanUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setScanResult(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest('/api/owner/scan-menu', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setScanResult(res);
    } catch (err) {
      setScanResult({ success: false, message: err.message, extracted_items: [] });
    } finally {
      setScanning(false);
    }
  };

  if (loading) return <LoadingState />;
  if (!data?.restaurant) return null;

  const { restaurant, stats, recent_updates, price_history } = data;
  const items = restaurant.menu_items || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl bg-navy-900 p-7 text-white shadow-luxury-lg md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <RestaurantStatusBadge status={restaurant.status} />
            <span className="rounded bg-white/15 px-2.5 py-0.5 text-xs font-semibold">
              {restaurant.airport} · {restaurant.terminal}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold">{restaurant.name}</h1>
          <p className="mt-1 text-sm text-navy-200">{t('owner.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={toggleRestaurantStatus}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-navy-900 shadow transition hover:bg-navy-100"
        >
          <Store className="h-4 w-4" />
          {restaurant.status === 'open' ? t('owner.markClosed') : t('owner.markOpen')}
        </button>
      </div>

      {notice && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      {/* Simple Summary KPIs */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="card-luxury p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-navy-500">{t('owner.totalItems')}</p>
          <p className="mt-1 text-3xl font-bold text-navy-900">{stats.total_items}</p>
        </div>
        <div className="card-luxury border-emerald-200 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{t('owner.availableItems')}</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{stats.available_items}</p>
        </div>
        <div className="card-luxury border-rose-200 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-700">{t('owner.soldOutItems')}</p>
          <p className="mt-1 text-3xl font-bold text-rose-700">{stats.sold_out_items}</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left: Add/Edit Form + Menu Scanner */}
        <div className="space-y-6">
          <form onSubmit={handleSaveItem} className="card-luxury space-y-3.5 p-6">
            <h2 className="text-base font-bold text-navy-900">
              {editingId ? t('owner.updateItem') : t('owner.addItem')}
            </h2>
            <div>
              <label className="label-luxury">{t('owner.itemName')}</label>
              <input
                type="text"
                required
                className="input-luxury"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-luxury">{t('owner.price')}</label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  className="input-luxury"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div>
                <label className="label-luxury">{t('owner.prepMinutes')}</label>
                <input
                  type="number"
                  min={1}
                  className="input-luxury"
                  value={form.prep_time_minutes}
                  onChange={(e) => setForm({ ...form, prep_time_minutes: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="label-luxury">{t('owner.category')}</label>
              <select
                className="input-luxury"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {(restaurant.menu_categories || ['General']).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-luxury">{t('owner.description')}</label>
              <textarea
                rows={2}
                className="input-luxury"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div>
              <label className="label-luxury">{t('owner.imageUrl')}</label>
              <input
                type="url"
                placeholder="https://..."
                className="input-luxury"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy-800">
              <input
                type="checkbox"
                checked={form.is_veg}
                onChange={(e) => setForm({ ...form, is_veg: e.target.checked })}
              />
              {t('owner.isVeg')}
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                <Plus className="h-4 w-4" />
                {editingId ? t('owner.updateItem') : t('owner.saveItem')}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_ITEM);
                  }}
                  className="btn-secondary"
                >
                  {t('common.cancel')}
                </button>
              )}
            </div>
          </form>

          {/* Add Category */}
          <form onSubmit={handleAddCategory} className="card-luxury p-5">
            <label className="label-luxury">{t('owner.addCategory')}</label>
            <div className="flex gap-2">
              <input
                type="text"
                className="input-luxury"
                placeholder={t('owner.newCategoryPlaceholder')}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
              <button type="submit" className="btn-secondary shrink-0">
                {t('common.add')}
              </button>
            </div>
          </form>

          {/* Gemini Vision Menu Scanner */}
          <div className="card-luxury p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <Camera className="h-4 w-4 text-gold-500" />
              {t('owner.scannerTitle')}
            </h3>
            <p className="mt-1 text-xs text-navy-600">{t('owner.scannerDesc')}</p>
            <label className="btn-secondary mt-3 w-full cursor-pointer text-xs">
              {scanning ? t('owner.scanning') : t('owner.uploadScan')}
              <input type="file" accept="image/*" className="hidden" onChange={handleScanUpload} />
            </label>
            {scanResult && (
              <div className="mt-3 rounded-lg border border-navy-100 bg-navy-50 p-3 text-xs text-navy-700">
                <p>{scanResult.message}</p>
                {scanResult.extracted_items?.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {scanResult.extracted_items.map((it, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>{it.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...EMPTY_ITEM,
                              name: it.name || '',
                              price: it.price || '',
                              description: it.description || '',
                              is_veg: Boolean(it.is_veg),
                            })
                          }
                          className="font-bold text-navy-900 underline"
                        >
                          Use
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Menu Table */}
        <div className="space-y-6 lg:col-span-2">
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy-900 px-4 py-3 text-white">
              <span className="text-xs font-semibold">
                {selectedIds.length} selected ({t('owner.bulkTitle')})
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulk('available')}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  {t('owner.markSelectedAvailable')}
                </button>
                <button
                  onClick={() => handleBulk('sold_out')}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                >
                  {t('owner.markSelectedSoldOut')}
                </button>
              </div>
            </div>
          )}

          <div className="card-luxury overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-navy-100 bg-navy-50 text-xs font-bold uppercase tracking-wider text-navy-600">
                  <tr>
                    <th className="p-3.5 w-10"></th>
                    <th className="p-3.5">{t('owner.itemName')}</th>
                    <th className="p-3.5">{t('owner.price')}</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-navy-50/40">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((id) => id !== item.id)
                                : [...prev, item.id]
                            )
                          }
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img src={item.image_url} alt={item.name} className="h-10 w-10 rounded-lg object-cover bg-navy-100" />
                          <div>
                            <p className="font-bold text-navy-900">{item.name}</p>
                            <div className="mt-0.5 flex items-center gap-2">
                              <VegBadge isVeg={item.is_veg} />
                              <span className="text-[11px] text-navy-500">{item.category}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 font-bold text-navy-900">₹{item.price}</td>
                      <td className="p-3.5">
                        <button type="button" onClick={() => toggleItemAvailability(item)}>
                          <AvailabilityBadge status={item.availability} />
                        </button>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleItemAvailability(item)}
                            title="Toggle Availability"
                            className="rounded-lg border border-navy-200 p-1.5 text-navy-700 hover:bg-navy-50"
                          >
                            {item.availability === 'available' ? (
                              <XCircle className="h-4 w-4 text-rose-600" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="rounded-lg border border-navy-200 p-1.5 text-navy-700 hover:bg-navy-50"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded-lg border border-navy-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="card-luxury p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-600">{t('owner.recentUpdates')}</h3>
              <ul className="mt-3 space-y-2 text-xs text-navy-700">
                {(recent_updates || []).slice(0, 5).map((u) => (
                  <li key={u.id} className="border-b border-navy-100 pb-2 last:border-0">
                    {u.summary}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-luxury p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-600">{t('owner.priceHistory')}</h3>
              <ul className="mt-3 space-y-2 text-xs text-navy-700">
                {(price_history || []).slice(0, 5).map((h) => (
                  <li key={h.id} className="flex justify-between border-b border-navy-100 pb-2 last:border-0">
                    <span className="truncate pr-2 font-medium">{h.item_name}</span>
                    <span className="font-bold">₹{h.old_price} → ₹{h.new_price}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
