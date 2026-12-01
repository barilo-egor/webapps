import React, { useEffect, useState, useCallback } from 'react';

const apiFetch = async (url, options = {}) => {
  const initData = window.Telegram?.WebApp?.initData || '';
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-TG-Init-Data': initData,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch {}
    throw new Error(`${res.status} ${res.statusText}${detail ? ' — ' + detail : ''}`);
  }
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
};

const categoriesApi = {
  list: () => apiFetch('/api/payment-type-category'),
  create: (name) =>
      apiFetch(`/api/payment-type-category?name=${encodeURIComponent(name)}`, { method: 'POST' }),
  remove: (pid) =>
      apiFetch(`/api/payment-type-category/${pid}`, { method: 'DELETE' }),
  toggleBinding: (catPid, typePid) =>
      apiFetch(`/api/payment-type-category/${catPid}?paymentTypePid=${typePid}`, { method: 'PATCH' }),
};

const typesApi = {
  list: () => apiFetch('/api/payment-types'),
};

function isBound(category, typePid) {
  if (!category) return false;
  const arr = category.paymentTypes || category.paymentTypePids;
  if (!Array.isArray(arr)) return false;
  return arr.some((item) =>
      typeof item === 'object' && item !== null ? item.pid === typePid : item === typePid
  );
}

function toggleBound(category, typePid) {
  const fieldName = Array.isArray(category.paymentTypes)
      ? 'paymentTypes'
      : 'paymentTypePids';
  const arr = category[fieldName] || [];
  const isObjectArray =
      arr.length > 0 && typeof arr[0] === 'object' && arr[0] !== null;
  const hasIt = arr.some((item) =>
      isObjectArray ? item.pid === typePid : item === typePid
  );

  let next;
  if (hasIt) {
    next = arr.filter((item) =>
        isObjectArray ? item.pid !== typePid : item !== typePid
    );
  } else {
    next = isObjectArray ? [...arr, { pid: typePid }] : [...arr, typePid];
  }

  return { ...category, [fieldName]: next };
}

function CategoryCreateModal({ onClose, onSubmit, isSubmitting }) {
  const [name, setName] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(true);
      return;
    }
    onSubmit(trimmed);
  };

  return (
      <div className="modal-overlay" onClick={onClose}>
        <div
            className="modal modal-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        >
          <div className="modal-header">
            <h2>
              <i className="fas fa-layer-group" aria-hidden="true"></i>
              Новая категория
            </h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="field">
                <label>
                  Название категории <span className="required">*</span>
                </label>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(false);
                    }}
                    placeholder="Введите название категории"
                    autoFocus
                    disabled={isSubmitting}
                    className={error ? 'invalid' : ''}
                />
                {error && (
                    <div className="hint hint-error">Название обязательно</div>
                )}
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
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Сохранение…' : 'Создать'}
              </button>
            </div>
          </form>
        </div>
      </div>
  );
}

function CategoryDeleteModal({ category, onClose, onConfirm, isSubmitting }) {
  return (
      <div className="modal-overlay" onClick={onClose}>
        <div
            className="modal modal-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
        >
          <div className="modal-header modal-header-danger">
            <h2>
              <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
              Подтверждение удаления
            </h2>
          </div>
          <div className="modal-body">
            <p className="confirm-text">
              Вы действительно хотите удалить категорию «{category.name}»?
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
              {isSubmitting ? 'Удаление…' : 'Да, удалить'}
            </button>
          </div>
        </div>
      </div>
  );
}

export default function CategoriesTab() {
  const [categories, setCategories] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showCreate, setShowCreate] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, tps] = await Promise.all([
        categoriesApi.list(),
        typesApi.list(),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setTypes(Array.isArray(tps) ? tps : []);
    } catch (err) {
      setError(err.message || 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleBinding = async (catPid, typePid) => {
    const prev = categories;
    setCategories((cats) =>
        cats.map((c) => (c.pid === catPid ? toggleBound(c, typePid) : c))
    );
    try {
      await categoriesApi.toggleBinding(catPid, typePid);
    } catch (err) {
      setCategories(prev);
      alert('Не удалось изменить привязку: ' + (err.message || ''));
    }
  };

  const handleCreate = async (name) => {
    setIsSubmitting(true);
    try {
      const created = await categoriesApi.create(name);
      if (created && created.pid != null) {
        setCategories((cats) => [...cats, created]);
      } else {
        await loadAll();
      }
      setShowCreate(false);
    } catch (err) {
      alert('Не удалось создать категорию: ' + (err.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setIsSubmitting(true);
    try {
      await categoriesApi.remove(toDelete.pid);
      setCategories((cats) => cats.filter((c) => c.pid !== toDelete.pid));
      setToDelete(null);
    } catch (err) {
      alert('Не удалось удалить категорию: ' + (err.message || ''));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
      <div className="cat-tab">
        <div className="cat-toolbar">
          <button
              type="button"
              className="btn btn-primary btn-create"
              onClick={() => setShowCreate(true)}
          >
            <i className="fas fa-plus-circle" aria-hidden="true"></i>
            Создать
          </button>
        </div>
      {loading && (
          <div className="state">
            <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
            <span>Загрузка…</span>
          </div>
      )}

      {!loading && error && (
          <div className="state state-error">
            <i className="fas fa-exclamation-circle" aria-hidden="true"></i>
            <span>{error}</span>
            <button type="button" className="btn btn-secondary" onClick={loadAll}>
              Повторить
            </button>
          </div>
      )}

      {!loading && !error && categories.length === 0 && (
          <div className="state state-empty">
            <i className="fas fa-inbox" aria-hidden="true"></i>
            <span>Категорий нет. Нажмите «+» чтобы создать первую.</span>
          </div>
      )}

      {!loading && !error && categories.length > 0 && (
          <div className="table-wrapper">
            <table className="cat-table">
              <thead>
              <tr>
                <th className="col-cat-name">Категория / Тип оплаты</th>
                {types.map((t) => (
                    <th key={t.pid} className="col-type">
                      {t.name}
                    </th>
                ))}
                <th aria-label="Удаление" className="col-action"></th>
              </tr>
              </thead>
              <tbody>
              {categories.map((cat) => (
                  <tr key={cat.pid}>
                    <td className="cell-cat-name" title={cat.name}>
                      {cat.name}
                    </td>
                    {types.map((t) => (
                        <td key={t.pid} className="cell-checkbox">
                          <input
                              type="checkbox"
                              checked={isBound(cat, t.pid)}
                              onChange={() => handleToggleBinding(cat.pid, t.pid)}
                              aria-label={`Привязать ${cat.name} к ${t.name}`}
                          />
                        </td>
                    ))}
                    <td className="cell-action">
                      <button
                          type="button"
                          className="btn-delete"
                          onClick={() => setToDelete(cat)}
                          aria-label={`Удалить категорию ${cat.name}`}
                          title="Удалить"
                      >
                        <i className="fas fa-times-circle" aria-hidden="true"></i>
                      </button>
                    </td>
                  </tr>
              ))}
              </tbody>
            </table>
          </div>
      )}

        {showCreate && (
            <CategoryCreateModal
                onClose={() => !isSubmitting && setShowCreate(false)}
                onSubmit={handleCreate}
                isSubmitting={isSubmitting}
            />
        )}

        {toDelete && (
            <CategoryDeleteModal
                category={toDelete}
                onClose={() => !isSubmitting && setToDelete(null)}
                onConfirm={handleDelete}
                isSubmitting={isSubmitting}
            />
        )}
      </div>
  );
}
