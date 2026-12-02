import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function MessageView({ code, onBack, onError }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!code) {
      setDetails(null);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    api
      .details(code)
      .then((result) => {
        if (alive) setDetails(result);
      })
      .catch((err) => {
        if (alive) {
          setDetails(null);
          onError(err.message || 'Не удалось загрузить сообщение');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [code, onError]);

  const custom = details ? details.text !== details.defaultText : false;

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
      <button type="button" className="btn back" onClick={onBack}>
        <i className="fa-solid fa-chevron-left" />
        <span>К списку</span>
      </button>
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
            <div className="block-title">
              <i className="fa-solid fa-lock" />
              Текст по умолчанию
            </div>
            <pre className="text readonly">{details.defaultText || 'Пусто'}</pre>
          </div>

          {custom && (
            <div className="block">
              <div className="block-title">Текст бота</div>
              <pre className="text">{details.text}</pre>
            </div>
          )}

          <div className="block">
            <div className="block-title">Подстановки</div>
            {details.placeholders.length === 0 ? (
              <p className="hint">В тексте нет подстановок.</p>
            ) : (
              <ol className="placeholders">
                {details.placeholders.map((text, index) => (
                  <li key={text}>
                    <span className="mono ph-index">{index + 1}</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="block">
            <div className="block-title">Файл</div>
            <p className="hint">{details.format ? `Прикреплён файл ${details.format}` : 'Файл не прикреплён'}</p>
          </div>
        </>
      )}
    </div>
  );
}
