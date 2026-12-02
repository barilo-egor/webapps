import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { countPlaceholders, validateText } from './placeholders.js';
import { ConfirmModal } from './ui.jsx';

export default function MessageView({ code, onNotify, onSaved, onDirtyChange }) {
  const [details, setDetails] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showDefault, setShowDefault] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const apply = useCallback((result) => {
    setDetails(result);
    setDraft(result.text);
  }, []);

  useEffect(() => {
    setShowDefault(false);
    setConfirmReset(false);
    if (!code) {
      setDetails(null);
      setDraft('');
      return undefined;
    }
    let alive = true;
    setLoading(true);
    setDetails(null);
    api
      .details(code)
      .then((result) => {
        if (alive) apply(result);
      })
      .catch((err) => {
        if (alive) onNotify(err.message || 'Не удалось загрузить сообщение', 'error');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [code, apply, onNotify]);

  const dirty = details ? draft !== details.text : false;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const custom = details ? details.text !== details.defaultText : false;

  const error = useMemo(() => {
    if (!details) return null;
    if (draft.length > details.maxLength) {
      return `Текст длиннее ${details.maxLength} символов.`;
    }
    return validateText(draft, details.placeholders.length);
  }, [details, draft]);

  const used = useMemo(() => countPlaceholders(draft), [draft]);

  const save = async () => {
    setBusy(true);
    try {
      await api.save(code, draft);
      const fresh = await api.details(code);
      apply(fresh);
      onSaved(code, fresh.text !== fresh.defaultText);
      onNotify('Сохранено', 'success');
    } catch (err) {
      onNotify(err.message || 'Не удалось сохранить', 'error');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      await api.reset(code);
      const fresh = await api.details(code);
      apply(fresh);
      onSaved(code, false);
      setConfirmReset(false);
      onNotify('Снова отправляется текст по умолчанию', 'success');
    } catch (err) {
      onNotify(err.message || 'Не удалось вернуть текст по умолчанию', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!code) {
    return (
      <div className="card view view-empty">
        <i className="fa-regular fa-message" />
        <p>Выберите сообщение в меню</p>
      </div>
    );
  }

  return (
    <div className="card view">
      {loading && !details && <div className="view-loading">Загрузка...</div>}
      {details && (
        <>
          <div className="view-head">
            <h2>{details.description}</h2>
            <div className="view-meta">
              <span className="mono">{details.name}</span>
              <span className="badge">{details.sectionName}</span>
              <span className={`badge ${custom ? 'badge-custom' : 'badge-default'}`}>
                {custom ? 'Задан свой текст' : 'Текст по умолчанию'}
              </span>
            </div>
          </div>

          <div className="block">
            <div className="block-title">Текст бота</div>
            <textarea
              className={`editor${error ? ' invalid' : ''}`}
              value={draft}
              rows={8}
              disabled={busy}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Текст бота"
            />
            <div className="editor-foot">
              <span className={`counter${draft.length > details.maxLength ? ' over' : ''}`}>
                {draft.length} / {details.maxLength}
              </span>
              {details.format && <span className="hint">У сообщения есть файл, текст идёт подписью к нему</span>}
            </div>
            {error && <div className="field-error">{error}</div>}
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={save} disabled={!dirty || Boolean(error) || busy}>
                {busy && <i className="fa-solid fa-spinner fa-spin" />}
                Сохранить
              </button>
              <button type="button" className="btn" onClick={() => setDraft(details.text)} disabled={!dirty || busy}>
                Отмена
              </button>
              {custom && (
                <button type="button" className="btn" onClick={() => setConfirmReset(true)} disabled={busy}>
                  Вернуть по умолчанию
                </button>
              )}
            </div>
          </div>

          <div className="block">
            <div className="block-title">Подстановки</div>
            {details.placeholders.length === 0 ? (
              <p className="hint">Бот не подставляет значения в этот текст.</p>
            ) : (
              <>
                <p className="hint">
                  В тексте {used} из {details.placeholders.length}. Подстановки пишутся как %s по порядку. Использовать
                  можно не все, но больше, чем есть в списке, нельзя.
                </p>
                <ol className="placeholders">
                  {details.placeholders.map((text, index) => (
                    <li key={index}>
                      <span className="mono ph-index">{index + 1}</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {details.subType !== 1 && <p className="hint">Вариант сообщения: {details.subType}.</p>}
          </div>

          <div className="block">
            <button type="button" className="btn" onClick={() => setShowDefault((value) => !value)}>
              <i className={`fa-solid fa-chevron-${showDefault ? 'down' : 'right'}`} />
              <span>Текст по умолчанию</span>
            </button>
            {showDefault && <pre className="text readonly">{details.defaultText || 'Пусто'}</pre>}
          </div>

          <div className="block">
            <div className="block-title">Файл</div>
            <p className="hint">{details.format ? `Прикреплён файл ${details.format}` : 'Файл не прикреплён'}</p>
          </div>
        </>
      )}
      {confirmReset && (
        <ConfirmModal
          title="Вернуть текст по умолчанию?"
          text="Свой текст будет заменён текстом по умолчанию. Это нельзя отменить."
          confirmText="Вернуть"
          busy={busy}
          onCancel={() => setConfirmReset(false)}
          onConfirm={reset}
        />
      )}
    </div>
  );
}
