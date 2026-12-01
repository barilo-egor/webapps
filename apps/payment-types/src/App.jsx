import React, { useEffect, useState, useCallback, useRef } from 'react';
import MessagesTab from './MessagesTab.jsx';
import CategoriesTab from './CategoriesTab.jsx';
import './App.css';

// =============================================================
// API CLIENT
// =============================================================
// Все запросы идут с заголовком X-TG-Init-Data — Telegram.WebApp.initData.
// Бэкенд обязан валидировать его подпись (HMAC-SHA256) до любых операций.
//
// Контракт бэкенда:
//   GET    /api/payment-types
//          -> [{ pid, name, dealType, fiatCurrency, minSum,
//               requisiteAdditionalText, isOn, requestPhone, firstDealBonusAmount,
//               discounts: [...],
//               requiredReceipt: { name, description, priority, requestMessage } }, ...]
//          requestPhone — признак «Запрос телефона» (boolean): бот спросит у
//          клиента номер телефона при выборе этого типа оплаты.
//   POST   /api/payment-types
//          <- { name, dealType, fiatCurrency, minSum,
//              requisiteAdditionalText, isOn, requestPhone, firstDealBonusAmount,
//              requiredReceipt: 'NOT_REQUIRED' }
//          -> созданный объект
//   PUT    /api/payment-types
//          <- { pid, name, dealType, fiatCurrency, minSum,
//              requisiteAdditionalText, requestPhone, firstDealBonusAmount, discounts: [...],
//              requiredReceipt: 'PDF' }
//          -> обновлённый объект
//          (ранее было PATCH; бэк перевёл обновление на PUT)
//   GET    /api/filters/required-receipt
//          -> [{ name: 'NOT_REQUIRED', description: 'Не требуется', priority: 0 }, ...]
//          Требуемый чек приходит объектом, а ОТПРАВЛЯЕТСЯ строкой (name).
//   DELETE /api/payment-types/{pid}                          -> 200 / 204
//   PATCH  /api/payment-types/{pid}/activation?isOn=true     -> 200
// =============================================================
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/payment-types';

const getInitData = () => {
  try {
    return window.Telegram?.WebApp?.initData || '';
  } catch {
    return '';
  }
};

const apiFetch = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-TG-Init-Data': getInitData(),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  return res.json();
};

const realApi = {
  list: () => apiFetch(API_BASE),
  create: (data) =>
      apiFetch(API_BASE, { method: 'POST', body: JSON.stringify(data) }),
  update: (data) =>
      apiFetch(API_BASE, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (pid) => apiFetch(`${API_BASE}/${pid}`, { method: 'DELETE' }),
  toggleActive: (pid, isOn) =>
      apiFetch(`${API_BASE}/${pid}/activation?isOn=${isOn}`, { method: 'PATCH' }),
  // Валюты приходят как [{name, displayName}, ...]:
  // в UI показываем displayName, на бэк шлём name.
  listFiats: () => apiFetch('/api/constants/fiat'),
  // Требуемый чек: [{name, description, priority, requestMessage}, ...]
  // в UI показываем description, на бэк шлём name (строкой).
  listRequiredReceipts: () => apiFetch('/api/filters/required-receipt'),
};

const paymentTypesApi = realApi;


// =============================================================
// СПРАВОЧНИКИ
// Валюты получаются с бэка через GET /api/constants/fiat — список объектов
// [{name, displayName}]. В UI показывается displayName, на бэк шлётся name.
const TABS = [
  { id: 'types', title: 'Типы оплат' },
  { id: 'categories', title: 'Категории' },
  { id: 'messages', title: 'Сообщения' },
];

const DEAL_TYPES = [
  { value: 'BUY', label: 'Покупка', icon: 'fa-shopping-cart' },
  { value: 'SELL', label: 'Продажа', icon: 'fa-tag' },
];

// =============================================================
// MODAL: создание/редактирование типа оплаты
// =============================================================
function PaymentTypeFormModal({ initial, fiats, receipts, onClose, onSubmit, isSubmitting }) {
  const isEdit = Boolean(initial?.pid);

  const [dealType, setDealType] = useState(initial?.dealType || 'SELL');
  const [name, setName] = useState(initial?.name || '');
  const [fiatCurrency, setFiatCurrency] = useState(
      initial?.fiatCurrency || (fiats && fiats[0]?.name) || ''
  );
  const [minSum, setMinSum] = useState(
      initial?.minSum != null ? String(initial.minSum) : ''
  );
  // Требуемый чек: с бэка приходит объектом, храним и отправляем name (строку).
  const [requiredReceipt, setRequiredReceipt] = useState(
      initial?.requiredReceipt?.name || 'NOT_REQUIRED'
  );
  // При создании — пустой массив (показывается "Скидок нет").
  // При редактировании — сортируем по maxAmount по возрастанию.
  const [discounts, setDiscounts] = useState(
      initial?.discounts && initial.discounts.length > 0
          ? [...initial.discounts]
              .sort((a, b) => (Number(a.maxAmount) || 0) - (Number(b.maxAmount) || 0))
              .map((d) => ({
                percent: d.percent != null ? String(d.percent) : '',
                maxAmount: d.maxAmount != null ? String(d.maxAmount) : '',
              }))
          : []
  );
  // «Запрос телефона»: по умолчанию выключен (ТЗ), при редактировании — с бэка.
  const [requestPhone, setRequestPhone] = useState(Boolean(initial?.requestPhone));
  const [firstDealBonus, setFirstDealBonus] = useState(
      String(initial?.firstDealBonusAmount ?? 0)
  );
  const [additionalText, setAdditionalText] = useState(
      initial?.requisiteAdditionalText || ''
  );
  const [errors, setErrors] = useState({
    name: false,
    fiatCurrency: false,
    minSum: false,
  });

  const handleAddDiscount = () => {
    setDiscounts((prev) => [...prev, { percent: '', maxAmount: '' }]);
  };

  const handleRemoveDiscount = (idx) => {
    setDiscounts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDiscountChange = (idx, field, value) => {
    setDiscounts((prev) =>
        prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d))
    );
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const minSumNum = Number(minSum);
    const newErrors = {
      name: !trimmedName,
      fiatCurrency: !fiatCurrency,
      minSum: minSum === '' || Number.isNaN(minSumNum) || minSumNum < 0,
    };
    setErrors(newErrors);
    if (newErrors.name || newErrors.fiatCurrency || newErrors.minSum) return;

    // Чистим скидки: убираем строки где оба поля пустые
    const cleanDiscounts = discounts
        .filter((d) => d.percent !== '' || d.maxAmount !== '')
        .map((d) => ({
          percent: Number(d.percent),
          maxAmount: Number(d.maxAmount),
        }));

    const payload = {
      name: trimmedName,
      dealType,
      fiatCurrency,
      minSum: minSumNum,
      requisiteAdditionalText: additionalText.trim(),
      // На бэк уходит строка-enum (NOT_REQUIRED | ANY | PDF).
      requiredReceipt,
      requestPhone,
      firstDealBonusAmount: Number(firstDealBonus),
    };

    if (isEdit) {
      payload.pid = initial.pid;
      payload.discounts = cleanDiscounts;
    } else {
      payload.isOn = true;
    }

    onSubmit(payload);
  };

  return (
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
            className="modal modal-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pt-form-title"
        >
          <div className="modal-header">
            <h2 id="pt-form-title">
              <i
                  className={isEdit ? 'fas fa-pen-to-square' : 'fas fa-plus-circle'}
                  aria-hidden="true"
              ></i>
              {isEdit ? 'Редактирование типа оплаты' : 'Создание типа оплаты'}
            </h2>
          </div>

          <div className="modal-body">
            {/* Тип сделки */}
            <div className="field">
              <label htmlFor="pt-dealtype">
                <i className="fas fa-exchange-alt" aria-hidden="true"></i>
                Тип сделки
              </label>
              <select
                  id="pt-dealtype"
                  value={dealType}
                  onChange={(e) => setDealType(e.target.value)}
              >
                {DEAL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                ))}
              </select>
            </div>

            {/* Название */}
            <div className="field">
              <label htmlFor="pt-name">
                <i className="fas fa-tag" aria-hidden="true"></i>
                Название <span className="required">*</span>
              </label>
              <input
                  id="pt-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: false }));
                  }}
                  className={errors.name ? 'invalid' : ''}
                  placeholder="Например: Карта, СБП, Опт"
                  autoFocus
                  maxLength={255}
              />
            </div>

            {/* Фиатная валюта */}
            <div className="field">
              <label htmlFor="pt-currency">
                <i className="fas fa-money-bill-wave" aria-hidden="true"></i>
                Фиатная валюта <span className="required">*</span>
              </label>
              <select
                  id="pt-currency"
                  value={fiatCurrency}
                  onChange={(e) => {
                    setFiatCurrency(e.target.value);
                    if (errors.fiatCurrency)
                      setErrors((p) => ({ ...p, fiatCurrency: false }));
                  }}
                  className={errors.fiatCurrency ? 'invalid' : ''}
              >
                {(fiats || []).map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.displayName}
                    </option>
                ))}
              </select>
            </div>

            {/* Минимальная сумма */}
            <div className="field">
              <label htmlFor="pt-minsum">
                <i className="fas fa-chart-line" aria-hidden="true"></i>
                Минимальная сумма <span className="required">*</span>
              </label>
              <input
                  id="pt-minsum"
                  type="number"
                  value={minSum}
                  onChange={(e) => {
                    setMinSum(e.target.value);
                    if (errors.minSum) setErrors((p) => ({ ...p, minSum: false }));
                  }}
                  className={errors.minSum ? 'invalid' : ''}
                  placeholder="Сумма"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
              />
            </div>

            {/* Требуемый чек */}
            <div className="field">
              <label htmlFor="pt-receipt">
                <i className="fas fa-receipt" aria-hidden="true"></i>
                Требуемый чек
              </label>
              <select
                  id="pt-receipt"
                  value={requiredReceipt}
                  onChange={(e) => setRequiredReceipt(e.target.value)}
              >
                {(receipts || []).map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.description}
                    </option>
                ))}
              </select>
            </div>

            {/* Запрос телефона — переключатель после «Требуемого чека» (ТЗ, рис. 1) */}
            <div className="field">
              <label className="phone-card" htmlFor="pt-phone">
                <span className="phone-card-text">
                  <span className="phone-card-title">
                    <i className="fas fa-mobile-alt" aria-hidden="true"></i>
                    Запрос телефона
                  </span>
                  <span className="phone-card-hint">
                    Перед поиском реквизитов у клиента будет запрошен номер телефона
                  </span>
                </span>
                <span className="switch">
                  <input
                      id="pt-phone"
                      type="checkbox"
                      checked={requestPhone}
                      onChange={(e) => setRequestPhone(e.target.checked)}
                  />
                  <span className="switch-track" aria-hidden="true"></span>
                </span>
              </label>
            </div>

            <div className="field">
              <label htmlFor="pt-bonus">
                <i className="fas fa-gift" aria-hidden="true"></i>
                Бонус за первую сделку, ₽
              </label>
              <input
                  id="pt-bonus"
                  type="text"
                  value={firstDealBonus}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^\d{0,9}$/.test(v)) setFirstDealBonus(v.replace(/^0+(?=\d)/, ''));
                  }}
                  placeholder="0"
                  inputMode="numeric"
              />
            </div>

            {/* Скидки */}
            <div className="field">
              <div className="field-header">
                <label>
                  <i className="fas fa-percent" aria-hidden="true"></i>
                  Скидки
                </label>
                <button
                    type="button"
                    className="btn-icon-add"
                    onClick={handleAddDiscount}
                    aria-label="Добавить скидку"
                    title="Добавить скидку"
                >
                  <i className="fas fa-plus-circle" aria-hidden="true"></i>
                </button>
              </div>
              <div className="discounts-table">
                <div className="discounts-thead">
                  <div>Процент (%)</div>
                  <div>Макс. сумма</div>
                  <div></div>
                </div>
                {discounts.map((d, idx) => (
                    <div className="discounts-row" key={idx}>
                      <input
                          type="number"
                          value={d.percent}
                          onChange={(e) =>
                              handleDiscountChange(idx, 'percent', e.target.value)
                          }
                          placeholder="%"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                      />
                      <input
                          type="text"
                          value={d.maxAmount}
                          onChange={(e) => {
                            const v = e.target.value.replace(',', '.');
                            if (v === '' || /^\d*\.?\d*$/.test(v)) {
                              handleDiscountChange(idx, 'maxAmount', v);
                            }
                          }}
                          placeholder="Макс. сумма"
                          inputMode="decimal"
                      />
                      <button
                          type="button"
                          className="btn-icon-delete"
                          onClick={() => handleRemoveDiscount(idx)}
                          aria-label="Удалить скидку"
                          title="Удалить скидку"
                      >
                        <i className="fas fa-times" aria-hidden="true"></i>
                      </button>
                    </div>
                ))}
                {discounts.length === 0 && (
                    <div className="discounts-empty">Нет скидок</div>
                )}
              </div>
            </div>

            {/* Дополнительный текст */}
            <div className="field">
              <label htmlFor="pt-addtext">
                <i className="fas fa-sticky-note" aria-hidden="true"></i>
                Дополнительный текст
              </label>
              <textarea
                  id="pt-addtext"
                  value={additionalText}
                  onChange={(e) => setAdditionalText(e.target.value)}
                  placeholder="Любые условия или комментарии..."
                  rows={3}
                  maxLength={2000}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
            >
              Отмена
            </button>
            <button
                type="button"
                className="btn btn-primary"
                onClick={handleSave}
                disabled={isSubmitting}
            >
              {isSubmitting ? (
                  <>
                    <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                    {isEdit ? 'Сохранение...' : 'Создание...'}
                  </>
              ) : (
                  <>
                    <i
                        className={isEdit ? 'fas fa-check' : 'fas fa-plus-circle'}
                        aria-hidden="true"
                    ></i>
                    {isEdit ? 'Сохранить' : 'Создать'}
                  </>
              )}
            </button>
          </div>
        </div>
      </div>
  );
}

// =============================================================
// MODAL: подтверждение удаления
// =============================================================
function DeleteConfirmModal({ item, onClose, onConfirm, isSubmitting }) {
  return (
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
            className="modal modal-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pt-delete-title"
        >
          <div className="modal-header modal-header-danger">
            <h2 id="pt-delete-title">
              <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
              Подтверждение
            </h2>
          </div>

          <div className="modal-body">
            <p className="confirm-text">
              Вы уверены, что хотите удалить тип оплаты{' '}
              <strong>«{item.name}»</strong>?
            </p>
          </div>

          <div className="modal-footer">
            <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
            >
              Отмена
            </button>
            <button
                type="button"
                className="btn btn-danger"
                onClick={onConfirm}
                disabled={isSubmitting}
            >
              {isSubmitting ? (
                  <>
                    <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                    Удаление...
                  </>
              ) : (
                  <>
                    <i className="fas fa-trash" aria-hidden="true"></i>
                    Да, удалить
                  </>
              )}
            </button>
          </div>
        </div>
      </div>
  );
}

// =============================================================
// СВОРАЧИВАЕМЫЙ БЛОК ТАБЛИЦЫ
// =============================================================
function TableSection({
                        dealType,
                        items,
                        fiats,
                        open,
                        onToggleOpen,
                        onRowDoubleClick,
                        onToggleActive,
                        onRowDelete,
                      }) {
  const meta = DEAL_TYPES.find((t) => t.value === dealType);
  // Карта name -> displayName для показа человекопонятных названий валют
  const fiatLabel = (name) => {
    if (!name) return '';
    const f = (fiats || []).find((x) => x.name === name);
    return f ? f.displayName : name;
  };
  return (
      <div className={`section ${open ? 'section-open' : ''}`}>
        <button
            type="button"
            className="section-header"
            onClick={onToggleOpen}
            aria-expanded={open}
        >
          <i
              className={`fas fa-chevron-right section-chevron ${
                  open ? 'open' : ''
              }`}
              aria-hidden="true"
          ></i>
          <span className="section-title">
          <i className={`fas ${meta.icon}`} aria-hidden="true"></i>
            {meta.label}
        </span>
          <span className="section-hint">
          Для редактирования дважды кликните по строке типа оплаты.
        </span>
        </button>

        {open && (
            <div className="section-body">
              {items.length === 0 ? (
                  <div className="section-empty">Нет записей</div>
              ) : (
                  <div className="table-wrapper">
                    <table className="pt-table">
                      <thead>
                      <tr>
                        <th className="col-toggle">Включение</th>
                        <th>Название</th>
                        <th>Фиатная валюта</th>
                        <th>Минимальная сумма</th>
                        <th>Требуемый чек</th>
                        <th className="col-phone" title="Запрос телефона">Телефон</th>
                        <th className="col-bonus" title="Бонус за первую сделку">Бонус</th>
                        <th aria-label="Удаление" className="col-action"></th>
                      </tr>
                      </thead>
                      <tbody>
                      {items.map((it) => (
                          <tr
                              key={it.pid}
                              className="row-editable"
                              onDoubleClick={() => onRowDoubleClick(it)}
                          >
                            <td
                                className="cell-toggle"
                                onDoubleClick={(e) => e.stopPropagation()}
                            >
                              <input
                                  type="checkbox"
                                  checked={!!it.isOn}
                                  onChange={(e) =>
                                      onToggleActive(it, e.target.checked)
                                  }
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Включение ${it.name}`}
                              />
                            </td>
                            <td className="cell-name" title={it.name}>
                              {it.name}
                            </td>
                            <td>{fiatLabel(it.fiatCurrency)}</td>
                            <td>{formatNumber(it.minSum)}</td>
                            <td className="cell-receipt">
                              {it.requiredReceipt?.description || '—'}
                            </td>
                            {/* Признак включён — отметка, выключен — пусто (ТЗ, рис. 2) */}
                            <td className="cell-phone">
                              {it.requestPhone && (
                                  <span className="phone-mark" title="Запрос телефона включён">
                                    <i className="fas fa-check" aria-label="Запрос телефона включён"></i>
                                  </span>
                              )}
                            </td>
                            <td className="cell-bonus">
                              {it.firstDealBonusAmount > 0 && `${formatNumber(it.firstDealBonusAmount)} ₽`}
                            </td>
                            <td className="cell-action">
                              <button
                                  type="button"
                                  className="btn-delete"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRowDelete(it);
                                  }}
                                  aria-label={`Удалить ${it.name}`}
                                  title="Удалить"
                              >
                                <i
                                    className="fas fa-times-circle"
                                    aria-hidden="true"
                                ></i>
                              </button>
                            </td>
                          </tr>
                      ))}
                      </tbody>
                    </table>
                  </div>
              )}
            </div>
        )}
      </div>
  );
}

// =============================================================
// УТИЛИТЫ
// =============================================================
function formatNumber(n) {
  if (n == null || n === '') return '';
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return new Intl.NumberFormat('ru-RU').format(num);
}

function haptic(kind) {
  try {
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.(kind);
  } catch {}
}

// =============================================================
// MAIN APP
// =============================================================
export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [fiats, setFiats] = useState([]);
  const [receipts, setReceipts] = useState([]); // справочник «Требуемый чек»

  const [editing, setEditing] = useState(null); // null | 'new' | объект
  const [toDelete, setToDelete] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [openSections, setOpenSections] = useState({ BUY: false, SELL: false });

  const [tab, setTab] = useState('types');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
  }, []);

  // Загружаем справочник валют один раз при mount
  useEffect(() => {
    paymentTypesApi
        .listFiats()
        .then((data) => setFiats(Array.isArray(data) ? data : []))
        .catch(() => {

          setFiats([]);
        });
  }, []);

  // Справочник «Требуемый чек»: [{name, description, priority}, ...]
  useEffect(() => {
    paymentTypesApi
        .listRequiredReceipts()
        .then((data) => setReceipts(Array.isArray(data) ? data : []))
        .catch(() => setReceipts([]));
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await paymentTypesApi.list();
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (e) {
      setError(e.message || 'Не удалось загрузить типы оплат');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Создание / редактирование
  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    try {
      if (payload.pid) {
        const updated = await paymentTypesApi.update(payload);
        if (updated && updated.pid != null) {
          setItems((prev) =>
              prev.map((it) => (it.pid === updated.pid ? updated : it))
          );
        } else {
          // Фоллбэк: применяем то что отправили локально
          setItems((prev) =>
              prev.map((it) => (it.pid === payload.pid ? { ...it, ...payload } : it))
          );
        }
      } else {
        const created = await paymentTypesApi.create(payload);
        if (created && created.pid != null) {
          setItems((prev) => [...prev, created]);
        } else {
          await loadItems();
        }
      }
      setEditing(null);
      haptic('success');
    } catch (e) {
      haptic('error');
      alert('Ошибка при сохранении: ' + (e.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Удаление
  const handleDelete = async () => {
    if (!toDelete) return;
    setIsSubmitting(true);
    try {
      await paymentTypesApi.remove(toDelete.pid);
      // Перезагружаем весь список с бэка, чтобы UI отражал реальное состояние БД
      // (а не наше предположение о том что DELETE сработал).
      // Если бэк по какой-то причине не удалил запись — она снова появится,
      // и пользователь не будет введён в заблуждение.
      await loadItems();
      setToDelete(null);
      haptic('success');
    } catch (e) {
      haptic('error');
      alert('Ошибка при удалении: ' + (e.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Переключение чекбокса включения (быстрый запрос)
  const handleToggleActive = async (item, isOn) => {
    // Оптимистичное обновление UI
    setItems((prev) =>
        prev.map((it) => (it.pid === item.pid ? { ...it, isOn } : it))
    );
    try {
      await paymentTypesApi.toggleActive(item.pid, isOn);
      haptic('success');
    } catch (e) {
      // Откат если не получилось
      setItems((prev) =>
          prev.map((it) => (it.pid === item.pid ? { ...it, isOn: !isOn } : it))
      );
      haptic('error');
      alert('Не удалось изменить статус: ' + (e.message || ''));
    }
  };

  // Группировка по типу сделки.
  // Сортировку по fiatCurrency делает бэк (см. ТЗ),
  // фронт показывает в полученном порядке.
  const buyItems = items.filter((it) => it.dealType === 'BUY');
  const sellItems = items.filter((it) => it.dealType === 'SELL');

  return (
      <div className="app">
        <div className="container">
          <header className="page-header">
            <h1>
              <i className="fas fa-credit-card" aria-hidden="true"></i>
              Управление типами оплат
            </h1>
            {tab === 'types' && (
                <button
                    type="button"
                    className="btn btn-primary btn-create"
                    onClick={() => setEditing('new')}
                >
                  <i className="fas fa-plus-circle" aria-hidden="true"></i>
                  Создать
                </button>
            )}
          </header>

          <div className="tabs" role="tablist">
            {TABS.map((t) => (
                <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={`tab${tab === t.id ? ' active' : ''}`}
                    onClick={() => setTab(t.id)}
                >
                  {t.title}
                </button>
            ))}
          </div>

          <main className="content">
            {tab === 'messages' && <MessagesTab showToast={showToast} />}

            {tab === 'categories' && <CategoriesTab />}

            {tab === 'types' && loading && (
                <div className="state state-loading">
                  <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                  <span>Загрузка...</span>
                </div>
            )}

            {tab === 'types' && !loading && error && (
                <div className="state state-error">
                  <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>
                  <span>{error}</span>
                  <button className="btn btn-secondary" onClick={loadItems}>
                    <i className="fas fa-rotate" aria-hidden="true"></i>
                    Повторить
                  </button>
                </div>
            )}

            {tab === 'types' && !loading && !error && (
                <>
                  {/* Сначала "Покупка", затем "Продажа" — как требует ТЗ */}
                  <TableSection
                      dealType="BUY"
                      items={buyItems}
                      fiats={fiats}
                      open={openSections.BUY}
                      onToggleOpen={() =>
                          setOpenSections((s) => ({ ...s, BUY: !s.BUY }))
                      }
                      onRowDoubleClick={(it) => setEditing(it)}
                      onToggleActive={handleToggleActive}
                      onRowDelete={(it) => setToDelete(it)}
                  />
                  <TableSection
                      dealType="SELL"
                      items={sellItems}
                      fiats={fiats}
                      open={openSections.SELL}
                      onToggleOpen={() =>
                          setOpenSections((s) => ({ ...s, SELL: !s.SELL }))
                      }
                      onRowDoubleClick={(it) => setEditing(it)}
                      onToggleActive={handleToggleActive}
                      onRowDelete={(it) => setToDelete(it)}
                  />
                </>
            )}
          </main>
        </div>

        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}

        {editing && (
            <PaymentTypeFormModal
                initial={editing === 'new' ? null : editing}
                fiats={fiats}
                receipts={receipts}
                onClose={() => !isSubmitting && setEditing(null)}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
            />
        )}

        {toDelete && (
            <DeleteConfirmModal
                item={toDelete}
                onClose={() => !isSubmitting && setToDelete(null)}
                onConfirm={handleDelete}
                isSubmitting={isSubmitting}
            />
        )}
      </div>
  );
}