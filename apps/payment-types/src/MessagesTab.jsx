import React, { useState } from 'react';
import MessageEditor from '../../shared/MessageEditor.jsx';
import { request } from '../../shared/request.js';

const MESSAGES = [
  { code: 'PAYMENT_TYPES_BUY', title: 'Выбор типа оплаты при покупке' },
  { code: 'PAYMENT_TYPES_SELL', title: 'Выбор типа оплаты при продаже' },
  {
    code: 'FIAT_INPUT_DETAILS',
    title: 'Ввод реквизитов при продаже',
    hint: 'Плейсхолдеры по порядку: %s — тип оплаты, %s — сумма, %s — валюта',
  },
  { code: 'GETTING_REQUISITES', title: 'Ожидание реквизитов' },
  { code: 'ASK_ALTERNATIVE_PAYMENT_TYPE', title: 'Реквизиты не найдены' },
  { code: 'PAYMENT_LINK', title: 'Текст ссылки на оплату' },
  { code: 'PAYMENT_REQ_IF_QR', title: 'Реквизит в виде QR' },
  { code: 'DEAL_PRICE_CHANGE_WARNING', title: 'Сумма изменена' },
  { code: 'ASK_FOR_RECEIPTS', title: 'Запрос чека' },
  { code: 'ASK_FOR_PDF_RECEIPTS', title: 'Запрос PDF чека' },
  {
    code: 'FIRST_DEAL_BONUS_MESSAGE',
    title: 'Бонус за первую сделку',
    hint: 'Плейсхолдер: %1$s — сумма бонуса',
  },
];

const saveMessage = (code, text) =>
    request(`/api/message_image/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: { text },
    });

export default function MessagesTab({ showToast }) {
  const [texts, setTexts] = useState({});
  const [saved, setSaved] = useState({});
  const [saving, setSaving] = useState(false);

  const setText = (code, value) => setTexts((p) => ({ ...p, [code]: value }));

  const onLoaded = (code, value) => {
    setTexts((p) => ({ ...p, [code]: value }));
    setSaved((p) => ({ ...p, [code]: value }));
  };

  const changed = MESSAGES.filter((m) => (texts[m.code] ?? '') !== (saved[m.code] ?? ''));

  const save = async () => {
    if (!changed.length) {
      showToast('Тексты не менялись. Изображения и видео сохраняются сразу при загрузке', 'info');
      return;
    }
    setSaving(true);
    try {
      for (const m of changed) {
        const text = texts[m.code] ?? '';
        await saveMessage(m.code, text);
        setSaved((p) => ({ ...p, [m.code]: text }));
      }
      showToast(changed.length === 1 ? 'Сообщение сохранено' : 'Сообщения сохранены', 'success');
    } catch (e) {
      showToast(e.message || 'Не удалось сохранить', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
      <>
        <div className="messages-card">
          <div className="messages-header">
            <span className="messages-title">
              <i className="fas fa-comment-dots" aria-hidden="true"></i>
              Шаблоны сообщений
            </span>
            <span className="messages-hint">Плейсхолдеры подставляются автоматически</span>
          </div>
          <div className="msg-list">
            {MESSAGES.map((m) => (
                <MessageEditor
                    key={m.code}
                    code={m.code}
                    title={m.title}
                    hint={m.hint}
                    showToast={showToast}
                    value={texts[m.code] ?? ''}
                    onChange={(v) => setText(m.code, v)}
                    onLoaded={(v) => onLoaded(m.code, v)}
                />
            ))}
          </div>
        </div>

        <div className="save-row">
          <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
            <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-check'} aria-hidden="true"></i>
            {saving ? 'Сохранение...' : 'Сохранить сообщения'}
          </button>
        </div>
      </>
  );
}
