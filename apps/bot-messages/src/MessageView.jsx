import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { countPlaceholders, validateText } from './placeholders.js';
import { ConfirmModal } from './ui.jsx';

const FORMATS = ['.jpg', '.jpeg', '.png', '.gif', '.mp4'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function MessageView({ code, onNotify, onSaved, onDirtyChange }) {
  const [details, setDetails] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showDefault, setShowDefault] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState(false);
  const [fileUrl, setFileUrl] = useState(null);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState('');
  const inputRef = useRef(null);

  const apply = useCallback((result) => {
    setDetails(result);
    setDraft(result.text);
  }, []);

  useEffect(() => {
    setShowDefault(false);
    setConfirmReset(false);
    setConfirmDeleteFile(false);
    setFileError('');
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

  const format = details ? details.format : null;

  useEffect(() => {
    if (!code || !format) {
      setFileUrl(null);
      return undefined;
    }
    let alive = true;
    let url = null;
    api
      .fileBlob(code)
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setFileUrl(url);
      })
      .catch(() => {
        if (alive) setFileUrl(null);
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [code, format]);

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

  const refreshDetails = async () => {
    const fresh = await api.details(code);
    setDetails(fresh);
  };

  const pickFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileError('');
    const dot = file.name.lastIndexOf('.');
    const extension = dot < 0 ? '' : file.name.slice(dot).toLowerCase();
    if (!FORMATS.includes(extension)) {
      setFileError(`Допустимы только файлы ${FORMATS.join(', ')}.`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('Файл больше 10 МБ.');
      return;
    }
    setFileBusy(true);
    try {
      await api.uploadFile(code, file);
      await refreshDetails();
      onNotify('Файл сохранён', 'success');
    } catch (err) {
      setFileError(err.message || 'Не удалось загрузить файл');
    } finally {
      setFileBusy(false);
    }
  };

  const removeFile = async () => {
    setFileBusy(true);
    try {
      await api.deleteFile(code);
      await refreshDetails();
      setConfirmDeleteFile(false);
      onNotify('Файл удалён', 'success');
    } catch (err) {
      onNotify(err.message || 'Не удалось удалить файл', 'error');
    } finally {
      setFileBusy(false);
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
            {details.format && fileUrl && (
              <div className="file-preview">
                {details.format === '.mp4' ? (
                  <video src={fileUrl} controls playsInline />
                ) : (
                  <img src={fileUrl} alt="Файл сообщения" />
                )}
              </div>
            )}
            <p className="hint">
              {details.format
                ? `Прикреплён файл ${details.format}. Новый файл заменит его.`
                : 'Файл не прикреплён. Допустимы .jpg, .jpeg, .png, .gif, .mp4 до 10 МБ.'}
            </p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => inputRef.current?.click()} disabled={fileBusy}>
                {fileBusy && <i className="fa-solid fa-spinner fa-spin" />}
                {details.format ? 'Заменить файл' : 'Добавить файл'}
              </button>
              {details.format && (
                <button type="button" className="btn" onClick={() => setConfirmDeleteFile(true)} disabled={fileBusy}>
                  Удалить файл
                </button>
              )}
              <input
                ref={inputRef}
                type="file"
                accept={FORMATS.join(',')}
                hidden
                onChange={pickFile}
              />
            </div>
            {fileError && <div className="field-error">{fileError}</div>}
          </div>
        </>
      )}
      {confirmDeleteFile && (
        <ConfirmModal
          title="Удалить файл?"
          text="Сообщение будет отправляться без файла."
          confirmText="Удалить"
          busy={fileBusy}
          onCancel={() => setConfirmDeleteFile(false)}
          onConfirm={removeFile}
        />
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
