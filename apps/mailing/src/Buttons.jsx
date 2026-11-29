import { useState } from 'react';
import { Modal, Section } from './ui.jsx';

const BUTTON_LINK = /^(https:\/\/|tg:\/\/)[^\s]+$/i;

const EMPTY = { type: 'LINK', text: '', params: '' };

export function ButtonBadge({ type }) {
  return type === 'LINK' ? (
    <span className="badge blue">Ссылка</span>
  ) : (
    <span className="badge green">Реф. баланс</span>
  );
}

function validate(button) {
  if (!button.text.trim()) return 'Укажите текст кнопки';
  if (button.type === 'LINK') {
    return BUTTON_LINK.test(button.params) ? null : 'Адрес должен начинаться с https:// или tg://';
  }
  return /^[1-9]\d{0,8}$/.test(button.params) ? null : 'Сумма должна быть целым числом больше нуля';
}

export default function Buttons({ buttons, types, onChange }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const isLink = draft?.type === 'LINK';

  const open = () => {
    setError(null);
    setDraft(EMPTY);
  };

  const add = (e) => {
    e.preventDefault();
    const message = validate(draft);
    if (message) {
      setError(message);
      return;
    }
    onChange([...buttons, { ...draft, text: draft.text.trim() }]);
    setDraft(null);
  };

  const change = (patch) => {
    setError(null);
    setDraft({ ...draft, ...patch });
  };

  return (
    <Section
      icon="fa-hand-pointer"
      title="Кнопки к сообщению"
      hint="Пользователь увидит их под текстом сообщения"
      action={
        <button type="button" className="btn btn-soft" onClick={open}>
          <i className="fa-solid fa-plus" />
          Добавить
        </button>
      }
    >
      {buttons.length === 0 ? (
        <div className="empty">Кнопки не добавлены</div>
      ) : (
        <div className="card">
          <table className="responsive">
            <thead>
              <tr>
                <th>Текст кнопки</th>
                <th>Логика</th>
                <th>Параметры</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {buttons.map((button, index) => (
                <tr key={index}>
                  <td data-label="Текст кнопки">
                    <div className="value long">{button.text}</div>
                  </td>
                  <td data-label="Логика">
                    <div className="value">
                      <ButtonBadge type={button.type} />
                    </div>
                  </td>
                  <td data-label="Параметры">
                    <div className="value long">
                      {button.type === 'LINK' ? button.params : `${button.params} ₽`}
                    </div>
                  </td>
                  <td data-label="Действия">
                    <div className="value">
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label="Удалить кнопку"
                        onClick={() => onChange(buttons.filter((_, i) => i !== index))}
                      >
                        <i className="fa-regular fa-trash-can" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {draft && (
        <Modal
          title="Добавление кнопки"
          onClose={() => setDraft(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setDraft(null)}>
                Отмена
              </button>
              <button type="submit" form="button-form" className="btn btn-primary">
                Добавить
              </button>
            </>
          }
        >
          <form id="button-form" onSubmit={add}>
            <label className="field">
              <span>Текст кнопки *</span>
              <input
                className="input"
                maxLength={255}
                placeholder="Например: Перейти в каталог"
                value={draft.text}
                onChange={(e) => change({ text: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Логика кнопки</span>
              <select
                className="input"
                value={draft.type}
                onChange={(e) => change({ type: e.target.value, params: '' })}
              >
                {types.map((type) => (
                  <option key={type.name} value={type.name}>
                    {type.description}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{isLink ? 'URL-адрес *' : 'Сумма (рос. рубли) *'}</span>
              <input
                className="input"
                maxLength={isLink ? 255 : 9}
                inputMode={isLink ? 'url' : 'numeric'}
                placeholder={isLink ? 'https://…' : 'Например: 500'}
                value={draft.params}
                onChange={(e) =>
                  change({ params: isLink ? e.target.value.trim() : e.target.value.replace(/\D/g, '') })
                }
              />
            </label>
            {error && <div className="field-error">{error}</div>}
          </form>
        </Modal>
      )}
    </Section>
  );
}
