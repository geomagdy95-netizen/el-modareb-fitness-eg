import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  calculateMissingForDates,
  formatQty,
  PANTRY_CATEGORIES,
  PANTRY_ITEMS,
  PANTRY_MAP,
} from '../data/pantryCatalog';

/**
 * Shopping List & Kitchen Pantry Balance Panel
 * Lets users pick any ingredients from the meal catalog with custom quantities to buy,
 * auto-calculate missing items from planned week meals, check off purchased items directly
 * into their Kitchen Stock balance, and manage current pantry quantities.
 */
export default function ShoppingPantryPanel({
  state,
  planId,
  household,
  sharedMealsByDate,
  weekDateKeys,
  onUpdatePantry,
  onUpdateShoppingList,
  onPurchaseItems,
  onShowToast,
}) {
  const [view, setView] = useState('shopping'); // 'shopping' | 'pantry'
  const [catFilter, setCatFilter] = useState('all');

  const pantry = state.pantry || {};
  const shoppingList = state.shoppingList || {};
  const isFamily = Boolean(household && household.members?.length > 1);

  const activeShoppingIds = useMemo(
    () => Object.keys(shoppingList).filter((id) => Number(shoppingList[id]) > 0 && PANTRY_MAP[id]),
    [shoppingList]
  );

  const stockedCount = useMemo(
    () => Object.values(pantry).filter((v) => Number(v) > 0).length,
    [pantry]
  );

  const filteredItems = useMemo(() => {
    if (catFilter === 'all') return PANTRY_ITEMS;
    return PANTRY_ITEMS.filter((i) => i.category === catFilter);
  }, [catFilter]);

  const toggleInShopping = (item) => {
    const next = { ...shoppingList };
    if (Number(next[item.id]) > 0) {
      delete next[item.id];
    } else {
      next[item.id] = item.defaultBuy;
    }
    onUpdateShoppingList(next);
  };

  const adjustShoppingQty = (item, delta) => {
    const cur = Number(shoppingList[item.id]) || 0;
    const nextVal = Math.max(0, Number((cur + delta).toFixed(2)));
    const next = { ...shoppingList };
    if (nextVal <= 0) delete next[item.id];
    else next[item.id] = nextVal;
    onUpdateShoppingList(next);
  };

  const adjustPantryQty = (item, delta) => {
    const cur = Number(pantry[item.id]) || 0;
    const nextVal = Math.max(0, Number((cur + delta).toFixed(2)));
    const next = { ...pantry };
    if (nextVal <= 0) delete next[item.id];
    else next[item.id] = nextVal;
    onUpdatePantry(next);
  };

  const handleAutoFillFromWeek = () => {
    const missing = calculateMissingForDates(
      weekDateKeys,
      state.dailyLogs,
      planId,
      pantry,
      household?.members || null,
      sharedMealsByDate || null
    );
    const count = Object.keys(missing).length;
    if (count === 0) {
      onShowToast('ممتاز! رصيد مطبخك يكفي كل الوجبات المختارة للأسبوع (أو اختار وجبات الأول).');
      return;
    }
    const merged = { ...shoppingList };
    Object.entries(missing).forEach(([id, qty]) => {
      merged[id] = Math.max(Number(merged[id]) || 0, qty);
    });
    onUpdateShoppingList(merged);
    setView('shopping');
    onShowToast(
      isFamily
        ? `تمت إضافة ${count} عنصر ناقص لكل العيلة (${household.members.length} أفراد) ✓`
        : `تمت إضافة ${count} عنصر ناقص لوجبات الأسبوع ✓`
    );
  };

  const handleBuySingle = (itemId) => {
    const qty = Number(shoppingList[itemId]) || 0;
    if (qty <= 0) return;
    onPurchaseItems({ [itemId]: qty });
    onShowToast(`اتضاف ${formatQty(qty)} ${PANTRY_MAP[itemId]?.unit} ${PANTRY_MAP[itemId]?.name} لرصيد المطبخ ✓`);
  };

  const handleBuyAll = () => {
    if (activeShoppingIds.length === 0) return;
    const payload = {};
    activeShoppingIds.forEach((id) => {
      payload[id] = Number(shoppingList[id]);
    });
    onPurchaseItems(payload);
    onShowToast(`تم نقل ${activeShoppingIds.length} صنف لرصيد المطبخ ✓`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Switcher & Auto-Calculate Card */}
      <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="q-segmented">
          <button
            type="button"
            className={`q-seg-btn ${view === 'shopping' ? 'active' : ''}`}
            onClick={() => setView('shopping')}
          >
            قائمة المشتريات ({activeShoppingIds.length})
          </button>
          <button
            type="button"
            className={`q-seg-btn ${view === 'pantry' ? 'active' : ''}`}
            onClick={() => setView('pantry')}
          >
            رصيد المطبخ ({stockedCount})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="q-btn q-btn-subtle q-btn-sm"
            style={{ flex: 1 }}
            onClick={handleAutoFillFromWeek}
          >
            <Sparkles size={13} color="var(--emerald)" />{' '}
            {isFamily
              ? `احسب نواقص وجبات العيلة (${household.members.length} أفراد)`
              : 'احسب نواقص وجبات الأسبوع'}
          </button>

          {view === 'shopping' && activeShoppingIds.length > 0 && (
            <button
              type="button"
              className="q-btn q-btn-emerald q-btn-sm"
              onClick={handleBuyAll}
            >
              <CheckCheck size={14} /> اشتريت الكل ← للرصيد
            </button>
          )}
        </div>
      </section>

      {/* Active Shopping Cart Summary (Quick Check-off) */}
      {view === 'shopping' && activeShoppingIds.length > 0 && (
        <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="q-section-head" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShoppingCart size={15} color="var(--emerald)" />
              <h2 className="q-section-title">المحدد للشراء الآن ({activeShoppingIds.length})</h2>
            </div>
            <button
              type="button"
              className="q-btn q-btn-ghost q-btn-sm"
              style={{ color: 'var(--red)', fontSize: '0.74rem' }}
              onClick={() => {
                onUpdateShoppingList({});
                onShowToast('تم تفريغ القائمة');
              }}
            >
              <Trash2 size={13} /> تفريغ
            </button>
          </div>

          <div className="q-list">
            {activeShoppingIds.map((id) => {
              const item = PANTRY_MAP[id];
              const buyQty = Number(shoppingList[id]);
              const haveQty = Number(pantry[id]) || 0;
              return (
                <div key={id} className="q-list-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.name}</div>
                    <div className="q-quiet num" style={{ fontSize: '0.74rem' }}>
                      رصيدك الحالي: {formatQty(haveQty)} {item.unit}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 30, height: 30, borderRadius: 9 }}
                      aria-label={`تقليل ${item.name}`}
                      onClick={() => adjustShoppingQty(item, -item.step)}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="num" style={{ minWidth: 66, textAlign: 'center', fontWeight: 700, fontSize: '0.82rem' }}>
                      {formatQty(buyQty)} {item.unit}
                    </span>
                    <button
                      type="button"
                      className="q-step-circle"
                      style={{ width: 30, height: 30, borderRadius: 9 }}
                      aria-label={`زيادة ${item.name}`}
                      onClick={() => adjustShoppingQty(item, item.step)}
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      className="q-btn q-btn-emerald q-btn-sm"
                      style={{ padding: '6px 10px' }}
                      onClick={() => handleBuySingle(id)}
                    >
                      <Check size={13} /> اشتريته
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter Chips */}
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

      {/* Full Ingredients Catalog (Shopping Selection OR Pantry Stock Editor) */}
      <section className="q-card q-card-tight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="q-section-head" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {view === 'shopping' ? <ShoppingCart size={15} /> : <Package size={15} color="var(--emerald)" />}
            <h2 className="q-section-title">
              {view === 'shopping'
                ? 'كتالوج كل مكونات الوجبات (اختار اللي هتشتريه)'
                : 'تعديل رصيد المطبخ الحالي'}
            </h2>
          </div>
        </div>

        <div className="q-list">
          {filteredItems.map((item) => {
            const buyQty = Number(shoppingList[item.id]) || 0;
            const haveQty = Number(pantry[item.id]) || 0;
            const inCart = buyQty > 0;

            if (view === 'shopping') {
              return (
                <div key={item.id} className="q-list-row" style={{ gap: 8 }}>
                  <button
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'right', flex: 1 }}
                    onClick={() => toggleInShopping(item)}
                  >
                    <span className={`q-check ${inCart ? 'done' : ''}`}>
                      {inCart && <Check size={13} />}
                    </span>
                    <div>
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

            // Pantry stock balance editor view
            return (
              <div key={item.id} className="q-list-row" style={{ gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                  <div className="q-quiet" style={{ fontSize: '0.74rem' }}>
                    {haveQty > 0 ? 'متوفر للوجبات ✓' : 'غير متوفر حالياً'}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="q-step-circle"
                    style={{ width: 30, height: 30, borderRadius: 9 }}
                    onClick={() => adjustPantryQty(item, -item.step)}
                  >
                    <Minus size={13} />
                  </button>
                  <span
                    className="num"
                    style={{
                      minWidth: 68,
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      color: haveQty > 0 ? 'var(--emerald)' : 'var(--muted)',
                    }}
                  >
                    {formatQty(haveQty)} {item.unit}
                  </span>
                  <button
                    type="button"
                    className="q-step-circle"
                    style={{ width: 30, height: 30, borderRadius: 9 }}
                    onClick={() => adjustPantryQty(item, item.step)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
