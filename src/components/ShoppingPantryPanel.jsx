import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  calculateMissingForDates,
  formatQty,
  PANTRY_CATEGORIES,
  PANTRY_ITEMS,
  PANTRY_MAP,
} from '../data/pantryCatalog';

const CUSTOM_UNITS = ['قطعة', 'كيلو', 'جم', 'علبة', 'باكيت', 'لتر', 'كيس', 'زجاجة'];

const CUSTOM_CATEGORIES = [
  { id: 'home', label: 'بيت ومنظفات' },
  { id: 'drinks', label: 'مشروبات وبهارات' },
  { id: 'extra_food', label: 'أكل إضافي' },
  { id: 'care', label: 'عناية وأطفال' },
];

/**
 * Flexible Shopping List & Kitchen Pantry Balance Panel
 * Supports:
 * - Free-form custom house items (any name, quantity, unit, category, note, price)
 * - Exact custom quantity editing on both catalog items & kitchen pantry stock
 * - Supermarket basket check-off (partial checkout of only grabbed items OR buy all)
 * - Estimated budget total (EGP) + inline notes per item
 * - Flexible auto-calculate range (Today+Tomorrow OR full 7-day week, family-aware)
 * - Instant search over all meal ingredients + 1-tap WhatsApp copy/share
 */
export default function ShoppingPantryPanel({
  state,
  planId,
  household,
  familySize = 1,
  sharedMealsByDate,
  weekDateKeys,
  onUpdatePantry,
  onUpdateShoppingList,
  onUpdateShoppingExtras,
  onPurchaseItems,
  onShowToast,
}) {
  const [view, setView] = useState('shopping'); // 'shopping' | 'pantry'
  const [catFilter, setCatFilter] = useState('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [autoRange, setAutoRange] = useState('week'); // '2days' | 'week'

  // Custom item quick-add state
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('قطعة');
  const [customCat, setCustomCat] = useState('home');
  const [customNote, setCustomNote] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [showCustomOpts, setShowCustomOpts] = useState(false);

  // Inline item edit state (works for both catalog & custom items, and pantry direct input)
  const [editingKey, setEditingKey] = useState(null); // 'cat:itemId' | 'cus:id' | 'pan:itemId'
  const [editDraft, setEditDraft] = useState(null);

  const pantry = state.pantry || {};
  const shoppingList = state.shoppingList || {};
  const customShopping = Array.isArray(state.customShopping) ? state.customShopping : [];
  const shoppingMeta =
    state.shoppingMeta && typeof state.shoppingMeta === 'object' ? state.shoppingMeta : {};
  const isFamily = Boolean(household && household.members?.length > 1);

  const activeCatalogIds = useMemo(
    () => Object.keys(shoppingList).filter((id) => Number(shoppingList[id]) > 0 && PANTRY_MAP[id]),
    [shoppingList]
  );

  // Unified active cart items (both meal ingredients + custom house items), unchecked first
  const unifiedCart = useMemo(() => {
    const list = [];
    activeCatalogIds.forEach((id) => {
      const meta = PANTRY_MAP[id];
      const extra = shoppingMeta[id] || {};
      list.push({
        kind: 'catalog',
        key: `cat:${id}`,
        id,
        name: meta.name,
        qty: Number(shoppingList[id]),
        unit: meta.unit,
        step: meta.step,
        haveQty: Number(pantry[id]) || 0,
        note: extra.note || '',
        price: extra.price ? Number(extra.price) : 0,
        checked: Boolean(extra.checked),
      });
    });
    customShopping.forEach((item) => {
      const catLabel = CUSTOM_CATEGORIES.find((c) => c.id === item.category)?.label || 'إضافي';
      list.push({
        kind: 'custom',
        key: `cus:${item.id}`,
        id: item.id,
        name: item.name,
        qty: Number(item.qty) || 1,
        unit: item.unit || 'قطعة',
        step: item.unit === 'جم' ? 100 : item.unit === 'كيلو' ? 0.5 : 1,
        categoryLabel: catLabel,
        category: item.category || 'home',
        note: item.note || '',
        price: item.price ? Number(item.price) : 0,
        checked: Boolean(item.checked),
      });
    });
    return list.sort((a, b) => Number(a.checked) - Number(b.checked));
  }, [activeCatalogIds, shoppingList, shoppingMeta, pantry, customShopping]);

  const totalCartCount = unifiedCart.length;
  const checkedItems = unifiedCart.filter((x) => x.checked);
  const checkedCount = checkedItems.length;
  const totalEstimatedPrice = unifiedCart.reduce((sum, x) => sum + (Number(x.price) || 0), 0);

  const stockedCount = useMemo(
    () => Object.values(pantry).filter((v) => Number(v) > 0).length,
    [pantry]
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return PANTRY_ITEMS.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catFilter, catalogSearch]);

  // --- Catalog Shopping Helpers ---
  const toggleInShopping = (item) => {
    const next = { ...shoppingList };
    if (Number(next[item.id]) > 0) {
      delete next[item.id];
      const nextMeta = { ...shoppingMeta };
      delete nextMeta[item.id];
      onUpdateShoppingExtras?.({ shoppingMeta: nextMeta });
    } else {
      next[item.id] = item.defaultBuy;
    }
    onUpdateShoppingList(next);
  };

  const setCatalogShoppingQty = (itemId, exactQty) => {
    const val = Math.max(0, Number(Number(exactQty).toFixed(2)) || 0);
    const next = { ...shoppingList };
    if (val <= 0) {
      delete next[itemId];
      const nextMeta = { ...shoppingMeta };
      delete nextMeta[itemId];
      onUpdateShoppingExtras?.({ shoppingMeta: nextMeta });
    } else {
      next[itemId] = val;
    }
    onUpdateShoppingList(next);
  };

  const adjustShoppingQty = (item, delta) => {
    const cur = Number(shoppingList[item.id]) || 0;
    setCatalogShoppingQty(item.id, cur + delta);
  };

  const setPantryExactQty = (itemId, exactQty) => {
    const val = Math.max(0, Number(Number(exactQty).toFixed(2)) || 0);
    const next = { ...pantry };
    if (val <= 0) delete next[itemId];
    else next[itemId] = val;
    onUpdatePantry(next);
  };

  const adjustPantryQty = (item, delta) => {
    const cur = Number(pantry[item.id]) || 0;
    setPantryExactQty(item.id, cur + delta);
  };

  // --- Custom Item Handlers ---
  const handleAddCustomItem = (e) => {
    e.preventDefault();
    const clean = customName.trim();
    if (!clean) return;
    const newItem = {
      id: `cus_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      qty: Math.max(0.25, parseFloat(customQty) || 1),
      unit: customUnit,
      category: customCat,
      note: customNote.trim(),
      price: customPrice ? Math.max(0, parseFloat(customPrice) || 0) : 0,
      checked: false,
    };
    onUpdateShoppingExtras?.({ customShopping: [newItem, ...customShopping] });
    setCustomName('');
    setCustomQty('1');
    setCustomNote('');
    setCustomPrice('');
    setShowCustomOpts(false);
    onShowToast(`اتضاف "${clean}" لقائمة المشتريات ✓`);
  };

  const toggleCartChecked = (entry) => {
    if (entry.kind === 'catalog') {
      const cur = shoppingMeta[entry.id] || {};
      onUpdateShoppingExtras?.({
        shoppingMeta: {
          ...shoppingMeta,
          [entry.id]: { ...cur, checked: !entry.checked },
        },
      });
    } else {
      onUpdateShoppingExtras?.({
        customShopping: customShopping.map((c) =>
          c.id === entry.id ? { ...c, checked: !c.checked } : c
        ),
      });
    }
  };

  const adjustCartEntryQty = (entry, delta) => {
    if (entry.kind === 'catalog') {
      setCatalogShoppingQty(entry.id, entry.qty + delta);
    } else {
      const nextVal = Math.max(0, Number((entry.qty + delta).toFixed(2)));
      if (nextVal <= 0) {
        onUpdateShoppingExtras?.({
          customShopping: customShopping.filter((c) => c.id !== entry.id),
        });
      } else {
        onUpdateShoppingExtras?.({
          customShopping: customShopping.map((c) =>
            c.id === entry.id ? { ...c, qty: nextVal } : c
          ),
        });
      }
    }
  };

  const removeCartEntry = (entry) => {
    if (entry.kind === 'catalog') {
      setCatalogShoppingQty(entry.id, 0);
    } else {
      onUpdateShoppingExtras?.({
        customShopping: customShopping.filter((c) => c.id !== entry.id),
      });
    }
    if (editingKey === entry.key) {
      setEditingKey(null);
      setEditDraft(null);
    }
  };

  // --- Inline Editor (exact quantity, note, price, unit) ---
  const startEditEntry = (entry) => {
    setEditingKey(entry.key);
    setEditDraft({
      name: entry.name,
      qty: String(entry.qty),
      unit: entry.unit,
      note: entry.note || '',
      price: entry.price ? String(entry.price) : '',
    });
  };

  const saveEditEntry = (entry) => {
    if (!editDraft) return;
    const qtyVal = Math.max(0, parseFloat(editDraft.qty) || 0);
    const priceVal = editDraft.price ? Math.max(0, parseFloat(editDraft.price) || 0) : 0;
    const noteVal = (editDraft.note || '').trim();

    if (entry.kind === 'catalog') {
      setCatalogShoppingQty(entry.id, qtyVal);
      if (qtyVal > 0) {
        onUpdateShoppingExtras?.({
          shoppingMeta: {
            ...shoppingMeta,
            [entry.id]: {
              ...(shoppingMeta[entry.id] || {}),
              note: noteVal,
              price: priceVal,
            },
          },
        });
      }
    } else {
      const nameVal = (editDraft.name || '').trim() || entry.name;
      if (qtyVal <= 0) {
        onUpdateShoppingExtras?.({
          customShopping: customShopping.filter((c) => c.id !== entry.id),
        });
      } else {
        onUpdateShoppingExtras?.({
          customShopping: customShopping.map((c) =>
            c.id === entry.id
              ? {
                  ...c,
                  name: nameVal,
                  qty: qtyVal,
                  unit: editDraft.unit || c.unit,
                  note: noteVal,
                  price: priceVal,
                }
              : c
          ),
        });
      }
    }
    setEditingKey(null);
    setEditDraft(null);
    onShowToast('تم تعديل الصنف ✓');
  };

  // --- Auto-Calculate Missing Ingredients (2 Days vs Full Week) ---
  const handleAutoFillFromMeals = () => {
    // weekDateKeys[0]=yesterday, [1]=today, [2]=tomorrow ...
    const targetDates =
      autoRange === '2days'
        ? weekDateKeys.slice(1, 3)
        : weekDateKeys.slice(1);
    const missing = calculateMissingForDates(
      targetDates,
      state.dailyLogs,
      planId,
      pantry,
      household?.members || null,
      sharedMealsByDate || null,
      familySize
    );
    const count = Object.keys(missing).length;
    if (count === 0) {
      onShowToast(
        autoRange === '2days'
          ? 'رصيد مطبخك يكفي وجبات النهاردة وبكرة (أو اختار وجبات الأول).'
          : 'رصيد مطبخك يكفي وجبات الأسبوع المختارة (أو اختار وجبات الأول).'
      );
      return;
    }
    const merged = { ...shoppingList };
    Object.entries(missing).forEach(([id, qty]) => {
      merged[id] = Math.max(Number(merged[id]) || 0, qty);
    });
    onUpdateShoppingList(merged);
    setView('shopping');
    const rangeLabel = autoRange === '2days' ? 'النهاردة وبكرة' : 'الأسبوع';
    onShowToast(
      familySize > 1
        ? `تمت إضافة ${count} عنصر ناقص للأسرة (${familySize} أفراد) لـ ${rangeLabel} ✓`
        : `تمت إضافة ${count} عنصر ناقص لوجبات ${rangeLabel} ✓`
    );
  };

  // --- Checkout Handlers (Partial Basket OR All) ---
  const handleCheckoutChecked = () => {
    if (checkedCount === 0) return;
    const catalogPayload = {};
    const customIds = [];
    checkedItems.forEach((entry) => {
      if (entry.kind === 'catalog') catalogPayload[entry.id] = entry.qty;
      else customIds.push(entry.id);
    });
    onPurchaseItems(catalogPayload, customIds);
    onShowToast(
      `تم نقل ${checkedCount} صنف من السلة ✓`
    );
  };

  const handleBuyAll = () => {
    if (totalCartCount === 0) return;
    const catalogPayload = {};
    const customIds = [];
    unifiedCart.forEach((entry) => {
      if (entry.kind === 'catalog') catalogPayload[entry.id] = entry.qty;
      else customIds.push(entry.id);
    });
    onPurchaseItems(catalogPayload, customIds);
    onShowToast(`تم نقل ${totalCartCount} صنف ← لرصيد المطبخ ✓`);
  };

  const handleClearAllShopping = () => {
    const prevList = { ...shoppingList };
    const prevCustom = [...customShopping];
    const prevMeta = { ...shoppingMeta };
    onUpdateShoppingList({});
    onUpdateShoppingExtras?.({ customShopping: [], shoppingMeta: {} });
    onShowToast('تم تفريغ قائمة المشتريات', () => {
      onUpdateShoppingList(prevList);
      onUpdateShoppingExtras?.({ customShopping: prevCustom, shoppingMeta: prevMeta });
    });
  };

  // --- Copy / Share List for WhatsApp ---
  const handleCopyForWhatsApp = async () => {
    if (totalCartCount === 0) return;
    const lines = [
      isFamily ? `🛒 قائمة مشتريات ${household.name}:` : '🛒 قائمة المشتريات:',
      '',
    ];
    unifiedCart.forEach((item) => {
      const mark = item.checked ? '✅' : '▫️';
      const notePart = item.note ? ` (${item.note})` : '';
      const pricePart = item.price > 0 ? ` — ${item.price} ج.م` : '';
      lines.push(`${mark} ${item.name}: ${formatQty(item.qty)} ${item.unit}${notePart}${pricePart}`);
    });
    if (totalEstimatedPrice > 0) {
      lines.push('', `💰 الإجمالي التقديري: ${totalEstimatedPrice.toLocaleString('en-US')} ج.م`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onShowToast('تم نسخ القائمة جاهزة للواتساب ✓');
    } catch {
      onShowToast('تعذر النسخ التلقائي');
    }
  };

  const [autoFillOpen, setAutoFillOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Clean Compact Switcher + On-Demand Auto-Fill Trigger */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="q-segmented">
          <button
            type="button"
            className={`q-seg-btn ${view === 'shopping' ? 'active' : ''}`}
            onClick={() => setView('shopping')}
          >
            قائمة المشتريات ({totalCartCount})
          </button>
          <button
            type="button"
            className={`q-seg-btn ${view === 'pantry' ? 'active' : ''}`}
            onClick={() => setView('pantry')}
          >
            رصيد المطبخ ({stockedCount})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingInline: 2 }}>
          <button
            type="button"
            className={`q-action-chip ${autoFillOpen ? 'active' : ''}`}
            aria-expanded={autoFillOpen}
            onClick={() => setAutoFillOpen((v) => !v)}
          >
            <Sparkles size={12} color="var(--emerald)" />
            <span>احسب نواقص الوجبات تلقائياً</span>
          </button>
          {view === 'shopping' && totalEstimatedPrice > 0 && (
            <span className="q-quiet num" style={{ fontWeight: 700 }}>
              تقديري: {totalEstimatedPrice.toLocaleString('en-US')} ج.م
            </span>
          )}
        </div>

        {autoFillOpen && (
          <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span className="q-quiet" style={{ fontSize: '0.78rem' }}>
                نطاق الحساب:
              </span>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  type="button"
                  className={`q-pill ${autoRange === '2days' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                  onClick={() => setAutoRange('2days')}
                >
                  النهاردة وبكرة
                </button>
                <button
                  type="button"
                  className={`q-pill ${autoRange === 'week' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                  onClick={() => setAutoRange('week')}
                >
                  الأسبوع كله
                </button>
              </div>
            </div>
            <button
              type="button"
              className="q-btn q-btn-primary q-btn-sm q-btn-full"
              onClick={() => {
                handleAutoFillFromMeals();
                setAutoFillOpen(false);
              }}
            >
              <Sparkles size={13} />{' '}
              {familySize > 1
                ? `إضافة نواقص الأسرة (${familySize} أفراد) — ${autoRange === '2days' ? 'يومين' : 'الأسبوع'}`
                : `إضافة نواقص وجبات ${autoRange === '2days' ? 'النهاردة وبكرة' : 'الأسبوع'}`}
            </button>
          </section>
        )}
      </div>

      {/* Quick Add Free-Form Custom House Item */}
      {view === 'shopping' && (
        <section className="q-card q-card-tight">
          <form onSubmit={handleAddCustomItem} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
              <input
                type="text"
                className="q-input"
                style={{ flex: 1, minWidth: 0 }}
                placeholder="أضف أي صنف للبيت..."
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
              <button
                type="button"
                className={`q-icon-circle ${showCustomOpts ? 'q-todo-opt-active' : ''}`}
                aria-label="خيارات الصنف (الكمية والوحدة والسعر)"
                onClick={() => setShowCustomOpts((p) => !p)}
                style={{ flexShrink: 0 }}
              >
                <SlidersHorizontal size={15} />
              </button>
              <button
                type="submit"
                className="q-btn q-btn-primary q-btn-sm"
                style={{ height: 40, paddingInline: 12, flexShrink: 0 }}
                disabled={!customName.trim()}
              >
                <Plus size={14} /> إضافة
              </button>
            </div>

            {showCustomOpts && (
              <div className="q-todo-options-panel">
                <div className="q-grid-3">
                  <div>
                    <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الكمية</label>
                    <input
                      type="number"
                      step="any"
                      min="0.25"
                      className="q-input"
                      value={customQty}
                      onChange={(e) => setCustomQty(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الوحدة</label>
                    <select
                      className="q-input"
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                    >
                      {CUSTOM_UNITS.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>سعر (ج.م)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="اختياري"
                      className="q-input"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {CUSTOM_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`q-pill ${customCat === c.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
                      onClick={() => setCustomCat(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  className="q-input"
                  placeholder="ملاحظة (مثلاً: من كارفور / خالي سكر / مقاس 4)"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                />
              </div>
            )}
          </form>
        </section>
      )}

      {/* Active Unified Supermarket Shopping Cart */}
      {view === 'shopping' && totalCartCount > 0 && (
        <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div className="q-section-head" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShoppingCart size={15} color="var(--emerald)" />
              <h2 className="q-section-title">
                قائمة السوبر ماركت ({totalCartCount})
              </h2>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                onClick={handleCopyForWhatsApp}
              >
                <Copy size={13} /> نسخ للواتساب
              </button>
              <button
                type="button"
                className="q-btn q-btn-ghost q-btn-sm"
                style={{ color: 'var(--red)', fontSize: '0.74rem' }}
                onClick={handleClearAllShopping}
              >
                <Trash2 size={13} /> تفريغ
              </button>
            </div>
          </div>

          {/* Supermarket Progress & Budget Summary Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              padding: '8px 11px',
              borderRadius: 12,
              background: 'var(--bg)',
              border: '1px solid var(--hairline)',
              fontSize: '0.78rem',
            }}
          >
            <span className="q-quiet num">
              علّمت في السلة: <strong style={{ color: 'var(--emerald)' }}>{checkedCount}</strong> من{' '}
              <strong>{totalCartCount}</strong>
            </span>
            {totalEstimatedPrice > 0 && (
              <span className="num" style={{ fontWeight: 700 }}>
                تقديري: {totalEstimatedPrice.toLocaleString('en-US')} ج.م
              </span>
            )}
          </div>

          {/* Checkout Action Buttons (Partial Basket OR Buy All) */}
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {checkedCount > 0 && (
              <button
                type="button"
                className="q-btn q-btn-emerald q-btn-sm"
                style={{ flex: 1 }}
                onClick={handleCheckoutChecked}
              >
                <Check size={14} /> نقل اللي في السلة ← للرصيد ({checkedCount})
              </button>
            )}
            <button
              type="button"
              className={`q-btn ${checkedCount > 0 ? 'q-btn-subtle' : 'q-btn-emerald'} q-btn-sm`}
              style={{ flex: 1 }}
              onClick={handleBuyAll}
            >
              <CheckCheck size={14} /> اشتريت الكل ← للرصيد
            </button>
          </div>

          {/* Unified Cart Items List */}
          <div className="q-list">
            {unifiedCart.map((entry) => {
              const isEditing = editingKey === entry.key && editDraft;

              if (isEditing) {
                return (
                  <div
                    key={entry.key}
                    className="q-list-row"
                    style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
                  >
                    {entry.kind === 'custom' ? (
                      <input
                        type="text"
                        className="q-input"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                      />
                    ) : (
                      <strong style={{ fontSize: '0.88rem' }}>{entry.name}</strong>
                    )}
                    <div className="q-grid-3">
                      <div>
                        <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الكمية ({entry.unit})</label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          className="q-input"
                          value={editDraft.qty}
                          onChange={(e) => setEditDraft((d) => ({ ...d, qty: e.target.value }))}
                        />
                      </div>
                      {entry.kind === 'custom' ? (
                        <div>
                          <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الوحدة</label>
                          <select
                            className="q-input"
                            value={editDraft.unit}
                            onChange={(e) => setEditDraft((d) => ({ ...d, unit: e.target.value }))}
                          >
                            {CUSTOM_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>الوحدة</label>
                          <input type="text" className="q-input" value={entry.unit} disabled />
                        </div>
                      )}
                      <div>
                        <label className="q-quiet" style={{ display: 'block', marginBottom: 3 }}>السعر (ج.م)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="اختياري"
                          className="q-input"
                          value={editDraft.price}
                          onChange={(e) => setEditDraft((d) => ({ ...d, price: e.target.value }))}
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      className="q-input"
                      placeholder="ملاحظة سريعة (اختياري)"
                      value={editDraft.note}
                      onChange={(e) => setEditDraft((d) => ({ ...d, note: e.target.value }))}
                    />
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        onClick={() => {
                          setEditingKey(null);
                          setEditDraft(null);
                        }}
                      >
                        <X size={14} /> إلغاء
                      </button>
                      <button
                        type="button"
                        className="q-btn q-btn-primary q-btn-sm"
                        onClick={() => saveEditEntry(entry)}
                      >
                        <Check size={14} /> حفظ
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={entry.key} className="q-list-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      textAlign: 'right',
                      flex: 1,
                      minWidth: 150,
                    }}
                    onClick={() => toggleCartChecked(entry)}
                  >
                    <span
                      className={`q-check-circle ${entry.checked ? 'checked' : ''}`}
                      style={{ marginTop: 2, flexShrink: 0 }}
                    >
                      <Check size={13} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className={`q-todo-title ${entry.checked ? 'done' : ''}`} style={{ fontSize: '0.88rem' }}>
                        {entry.name}
                      </div>
                      <div className="q-todo-meta">
                        {entry.kind === 'custom' ? (
                          <span className="q-pill q-pill-subtle" style={{ padding: '1px 7px', fontSize: '0.67rem' }}>
                            {entry.categoryLabel}
                          </span>
                        ) : (
                          <span className="q-quiet num" style={{ fontSize: '0.72rem' }}>
                            رصيدك: {formatQty(entry.haveQty)} {entry.unit}
                          </span>
                        )}
                        {entry.price > 0 && (
                          <span className="num" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--emerald)' }}>
                            {entry.price} ج.م
                          </span>
                        )}
                        {entry.note && (
                          <span className="q-quiet" style={{ fontSize: '0.72rem' }}>
                            · {entry.note}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 28, height: 28, borderRadius: 8 }}
                      aria-label={`تقليل ${entry.name}`}
                      onClick={() => adjustCartEntryQty(entry, -entry.step)}
                    >
                      <Minus size={12} />
                    </button>
                    <button
                      type="button"
                      className="num"
                      title="اضغط لتعديل الكمية بالظبط أو إضافة ملاحظة وسعر"
                      style={{
                        minWidth: 64,
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        padding: '4px 6px',
                        borderRadius: 8,
                        background: 'var(--subtle)',
                      }}
                      onClick={() => startEditEntry(entry)}
                    >
                      {formatQty(entry.qty)} {entry.unit}
                    </button>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 28, height: 28, borderRadius: 8 }}
                      aria-label={`زيادة ${entry.name}`}
                      onClick={() => adjustCartEntryQty(entry, entry.step)}
                    >
                      <Plus size={12} />
                    </button>
                    <button
                      type="button"
                      className="q-todo-action-btn"
                      aria-label={`تعديل ${entry.name}`}
                      onClick={() => startEditEntry(entry)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="q-todo-action-btn danger"
                      aria-label={`حذف ${entry.name}`}
                      onClick={() => removeCartEntry(entry)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Category Filter for Meal Catalog / Pantry Stock */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--quiet)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="q-input"
            style={{ paddingRight: 36 }}
            placeholder="ابحث في مكونات الوجبات (فراخ، بيض، فريك، ماكريل...)"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`q-pill ${catFilter === 'all' ? 'q-pill-emerald' : 'q-pill-subtle'}`}
            style={{ padding: '6px 11px', fontSize: '0.78rem' }}
            onClick={() => setCatFilter('all')}
          >
            كل المكونات ({PANTRY_ITEMS.length})
          </button>
          {PANTRY_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`q-pill ${catFilter === c.id ? 'q-pill-emerald' : 'q-pill-subtle'}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setCatFilter(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Full Ingredients Catalog (Shopping Selection OR Pantry Stock Editor with Exact Quantity) */}
      <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="q-section-head" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {view === 'shopping' ? <ShoppingCart size={15} /> : <Package size={15} color="var(--emerald)" />}
            <h2 className="q-section-title">
              {view === 'shopping'
                ? 'كتالوج مكونات الوجبات (اختار اللي هتشتريه)'
                : 'تعديل رصيد المطبخ الحالي (اضغط الرقم للكتابة بالظبط)'}
            </h2>
          </div>
        </div>

        {filteredCatalog.length === 0 ? (
          <p className="q-quiet" style={{ textAlign: 'center', padding: 14 }}>
            مفيش مكون بالاسم ده في الكتالوج — تقدر تضيفه كصنف حر من الخانة اللي فوق!
          </p>
        ) : (
          <div className="q-list">
            {filteredCatalog.map((item) => {
              const buyQty = Number(shoppingList[item.id]) || 0;
              const haveQty = Number(pantry[item.id]) || 0;
              const inCart = buyQty > 0;
              const panEditKey = `pan:${item.id}`;
              const isPanEditing = editingKey === panEditKey && editDraft;

              if (view === 'shopping') {
                return (
                  <div key={item.id} className="q-list-row" style={{ gap: 8 }}>
                    <button
                      type="button"
                      style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'right', flex: 1, minWidth: 0 }}
                      onClick={() => toggleInShopping(item)}
                    >
                      <span className={`q-check ${inCart ? 'done' : ''}`}>
                        {inCart && <Check size={13} />}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                        <div className="q-quiet num" style={{ fontSize: '0.74rem' }}>
                          متوفر في البيت:{' '}
                          <strong style={{ color: haveQty > 0 ? 'var(--emerald)' : 'var(--quiet)' }}>
                            {formatQty(haveQty)} {item.unit}
                          </strong>
                        </div>
                      </div>
                    </button>

                    {inCart ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <button
                          type="button"
                          className="q-step-circle"
                          style={{ width: 28, height: 28, borderRadius: 8 }}
                          onClick={() => adjustShoppingQty(item, -item.step)}
                        >
                          <Minus size={12} />
                        </button>
                        <span className="num" style={{ minWidth: 58, textAlign: 'center', fontWeight: 700, fontSize: '0.78rem' }}>
                          {formatQty(buyQty)} {item.unit}
                        </span>
                        <button
                          type="button"
                          className="q-step-circle"
                          style={{ width: 28, height: 28, borderRadius: 8 }}
                          onClick={() => adjustShoppingQty(item, item.step)}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="q-btn q-btn-subtle q-btn-sm"
                        onClick={() => toggleInShopping(item)}
                      >
                        <Plus size={12} /> {item.defaultBuy} {item.unit}
                      </button>
                    )}
                  </div>
                );
              }

              // Pantry stock balance editor view (with direct exact quantity edit!)
              return (
                <div key={item.id} className="q-list-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 130 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                    <div className="q-quiet" style={{ fontSize: '0.74rem' }}>
                      {haveQty > 0 ? 'متوفر للوجبات ✓' : 'غير متوفر حالياً'}
                    </div>
                  </div>
                  {isPanEditing ? (
                    <form
                      style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        setPantryExactQty(item.id, parseFloat(editDraft.qty) || 0);
                        setEditingKey(null);
                        setEditDraft(null);
                      }}
                    >
                      <input
                        type="number"
                        step="any"
                        min="0"
                        className="q-input"
                        style={{ width: 84, height: 32, padding: '4px 8px' }}
                        value={editDraft.qty}
                        onChange={(e) => setEditDraft({ qty: e.target.value })}
                        autoFocus
                      />
                      <button type="submit" className="q-btn q-btn-primary q-btn-sm" style={{ height: 32 }}>
                        <Check size={13} />
                      </button>
                      <button
                        type="button"
                        className="q-btn q-btn-ghost q-btn-sm"
                        style={{ height: 32, paddingInline: 6 }}
                        onClick={() => {
                          setEditingKey(null);
                          setEditDraft(null);
                        }}
                      >
                        <X size={13} />
                      </button>
                    </form>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="q-step-circle"
                        style={{ width: 30, height: 30, borderRadius: 9 }}
                        onClick={() => adjustPantryQty(item, -item.step)}
                      >
                        <Minus size={13} />
                      </button>
                      <button
                        type="button"
                        className="num"
                        title="اضغط لكتابة الرصيد بالظبط"
                        style={{
                          minWidth: 70,
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          padding: '4px 6px',
                          borderRadius: 8,
                          background: 'var(--subtle)',
                          color: haveQty > 0 ? 'var(--emerald)' : 'var(--muted)',
                        }}
                        onClick={() => {
                          setEditingKey(panEditKey);
                          setEditDraft({ qty: String(haveQty) });
                        }}
                      >
                        {formatQty(haveQty)} {item.unit}
                      </button>
                      <button
                        type="button"
                        className="q-step-circle"
                        style={{ width: 30, height: 30, borderRadius: 9 }}
                        onClick={() => adjustPantryQty(item, item.step)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
