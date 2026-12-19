import React, { useEffect, useState } from 'react';
import {
  Check,
  ChefHat,
  Clock,
  Flame,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { evaluateRecipeStock, formatQty } from '../data/pantryCatalog';

/**
 * Full Visual Recipe Drawer — Shows Preparation Step Photos + Final Dish Photo,
 * Exact Plan-Scaled Ingredients Checklist, Live Pantry Stock Consumption ("هتاخد كام من رصيدك"),
 * 1-Tap Add Missing to Shopping List, Step-by-Step Guide, and Deduct/Select CTAs.
 */
export default function RecipeModal({
  recipe,
  planId,
  pantry,
  isSelectedForDay,
  isDeductedForDay,
  selectedDayLabel,
  onSelectForDay,
  onToggleDeduct,
  onAddMissingToShopping,
  onClose,
}) {
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [checkedIngs, setCheckedIngs] = useState({});

  useEffect(() => {
    if (!recipe) return;
    const lastIdx = Math.max(0, (recipe.prepGallery?.length || 1) - 1);
    setGalleryIdx(lastIdx);
    setCheckedIngs({});
  }, [recipe?.id]);

  if (!recipe) return null;

  const gallery =
    recipe.prepGallery && recipe.prepGallery.length > 0
      ? recipe.prepGallery
      : [{ stage: 'المنتج النهائي', image: recipe.finalImage, caption: recipe.shortDesc }];

  const activePhoto = gallery[Math.min(galleryIdx, gallery.length - 1)];
  const stockEval = evaluateRecipeStock(recipe.id, planId, pantry);

  const toggleIng = (idx) => {
    setCheckedIngs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div
      className="q-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`وصفة ${recipe.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="q-sheet q-recipe-sheet">
        {/* Top Bar */}
        <div className="q-section-head" style={{ marginBottom: 0 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="q-pill q-pill-emerald">
                <Clock size={11} /> {recipe.prepMin + recipe.cookMin} دقيقة
              </span>
              <span className="q-pill q-pill-subtle">{recipe.difficulty}</span>
              {recipe.tags?.slice(0, 2).map((t) => (
                <span key={t} className="q-pill q-pill-subtle">
                  {t}
                </span>
              ))}
            </div>
            <h2 className="q-section-title" style={{ fontSize: '1.08rem', lineHeight: 1.35 }}>
              {recipe.title}
            </h2>
          </div>
          <button type="button" className="q-icon-circle" aria-label="إغلاق" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Visual Gallery: Preparation Steps + Final Dish */}
        <div className="q-recipe-gallery">
          <div className="q-recipe-hero-wrap">
            <img
              src={activePhoto.image}
              alt={`${recipe.title} — ${activePhoto.stage}`}
              className="q-recipe-hero-img"
            />
            <span className="q-recipe-stage-badge">{activePhoto.stage}</span>
          </div>

          <p className="q-quiet" style={{ fontSize: '0.82rem', marginTop: 6, lineHeight: 1.55 }}>
            {activePhoto.caption}
          </p>

          {gallery.length > 1 && (
            <div className="q-recipe-thumbs" role="tablist" aria-label="صور التحضير والمنتج النهائي">
              {gallery.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === galleryIdx}
                  className={`q-recipe-thumb-btn ${idx === galleryIdx ? 'active' : ''}`}
                  onClick={() => setGalleryIdx(idx)}
                >
                  <img src={item.image} alt={item.stage} className="q-recipe-thumb-img" />
                  <span>{item.stage}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Full Macro Strip */}
        <div className="q-macro-strip">
          <div className="q-macro-box">
            <span className="q-quiet">السعرات</span>
            <strong className="num">{recipe.kcal}</strong>
          </div>
          <div className="q-macro-box">
            <span className="q-quiet">البروتين</span>
            <strong className="num" style={{ color: 'var(--emerald)' }}>
              {recipe.protein} جم
            </strong>
          </div>
          <div className="q-macro-box">
            <span className="q-quiet">الكارب</span>
            <strong className="num">{recipe.carbs} جم</strong>
          </div>
          <div className="q-macro-box">
            <span className="q-quiet">الدهون</span>
            <strong className="num">{recipe.fat} جم</strong>
          </div>
          <div className="q-macro-box">
            <span className="q-quiet">الألياف</span>
            <strong className="num">{recipe.fiber} جم</strong>
          </div>
        </div>

        {/* Live Pantry Stock Impact Section ("هتاخد كام من رصيدك؟") */}
        {stockEval.rows.length > 0 && (
          <div className="q-card q-card-tight" style={{ background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Package size={15} color="var(--emerald)" />
                <h3 className="q-section-title" style={{ fontSize: '0.9rem' }}>
                  سحب الوجبة من رصيد المطبخ
                </h3>
              </div>
              <span className={`q-pill ${stockEval.allEnough ? 'q-pill-emerald' : 'q-pill-amber'}`}>
                {stockEval.allEnough ? 'رصيدك يكفي ✓' : `ناقص ${stockEval.missingCount} عنصر`}
              </span>
            </div>

            <div className="q-list">
              {stockEval.rows.map((r) => (
                <div key={r.itemId} className="q-list-row" style={{ paddingBlock: 7, gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{r.name}</div>
                    <div className="q-quiet num" style={{ fontSize: '0.74rem' }}>
                      الوجبة هتاخد: <strong style={{ color: 'var(--ink)' }}>{formatQty(r.qty)} {r.unit}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {r.enough ? (
                      <span className="num" style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--emerald)' }}>
                        رصيدك {formatQty(r.available)} ← متبقي {formatQty(r.remaining)} {r.unit}
                      </span>
                    ) : (
                      <>
                        <span className="num" style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--amber)' }}>
                          رصيدك {formatQty(r.available)} (ناقص {formatQty(r.shortage)} {r.unit})
                        </span>
                        {onAddMissingToShopping && (
                          <button
                            type="button"
                            className="q-btn q-btn-subtle q-btn-sm"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            onClick={() => onAddMissingToShopping({ [r.itemId]: r.shortage })}
                          >
                            <Plus size={11} /> شراء
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {!stockEval.allEnough && onAddMissingToShopping && (
              <button
                type="button"
                className="q-btn q-btn-subtle q-btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => {
                  const missingMap = {};
                  stockEval.rows.forEach((r) => {
                    if (!r.enough) missingMap[r.itemId] = r.shortage;
                  });
                  onAddMissingToShopping(missingMap);
                }}
              >
                <ShoppingCart size={13} /> أضف نواقص الوجبة دي لقائمة المشتريات
              </button>
            )}
          </div>
        )}

        {/* Exact Ingredients Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="q-section-title" style={{ fontSize: '0.94rem' }}>
              المكونات والكميات الدقيقة لخطتك
            </h3>
            <span className="q-quiet" style={{ fontSize: '0.75rem' }}>
              اضغط للتعليم أثناء التجهيز
            </span>
          </div>
          <div className="q-list">
            {recipe.ingredients.map((ing, idx) => {
              const done = !!checkedIngs[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  className="q-list-row"
                  style={{
                    width: '100%',
                    textAlign: 'right',
                    opacity: done ? 0.55 : 1,
                    paddingBlock: 9,
                  }}
                  onClick={() => toggleIng(idx)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`q-check ${done ? 'done' : ''}`} style={{ width: 20, height: 20 }}>
                      {done && <Check size={12} />}
                    </span>
                    <span
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        textDecoration: done ? 'line-through' : 'none',
                      }}
                    >
                      {ing.item}
                    </span>
                  </div>
                  <span
                    className="q-quiet"
                    style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--emerald)', textAlign: 'left' }}
                  >
                    {ing.amount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step-by-Step Preparation Instructions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ChefHat size={16} color="var(--emerald)" />
            <h3 className="q-section-title" style={{ fontSize: '0.94rem' }}>
              طريقة التحضير خطوة بخطوة
            </h3>
          </div>
          <ol className="q-recipe-steps">
            {recipe.steps.map((st, idx) => (
              <li key={idx} className="q-recipe-step-item">
                <span className="q-recipe-step-num num">{idx + 1}</span>
                <span>{st}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Coach Tip */}
        {recipe.coachTip && (
          <div className="q-note-line" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Sparkles size={15} color="var(--emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>تكة المدرب:</strong> {recipe.coachTip}
            </span>
          </div>
        )}

        {/* Primary Action Footer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
          {isSelectedForDay && onToggleDeduct && (
            <button
              type="button"
              className={`q-btn q-btn-full ${isDeductedForDay ? 'q-btn-subtle' : 'q-btn-emerald'}`}
              style={{ whiteSpace: 'normal', textAlign: 'center' }}
              onClick={onToggleDeduct}
            >
              <Package size={15} />
              {isDeductedForDay
                ? 'تم الخصم من الرصيد ✓ (استرجاع)'
                : 'تم التحضير — خصم من الرصيد'}
            </button>
          )}
          <button
            type="button"
            className={`q-btn q-btn-full ${isSelectedForDay ? 'q-btn-subtle' : 'q-btn-primary'}`}
            style={{ whiteSpace: 'normal', textAlign: 'center' }}
            onClick={() => {
              onSelectForDay(recipe);
              onClose();
            }}
          >
            <Flame size={15} />
            {isSelectedForDay
              ? `مختارة ليوم ${selectedDayLabel} ✓ (إلغاء)`
              : `اختيار الوجبة ليوم ${selectedDayLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
}
