import { useEffect, useRef, useState } from 'react';
import { request } from '../../shared/request.js';
import { API, RECEIVERS } from './format.js';
import { plainText } from './markup.js';
import Buttons from './Buttons.jsx';
import Preview from './Preview.jsx';
import Schedule from './Schedule.jsx';
import TextEditor from './TextEditor.jsx';
import { Modal, Section } from './ui.jsx';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const IMAGE_TYPES = ['image/jpeg', 'image/png'];

const EMPTY = {
  receiveCondition: 'ALL',
  usersCount: '',
  text: '',
  image: null,
  buttons: [],
  dates: [],
  dailyTimes: [],
};

function validate(form, now) {
  if (form.receiveCondition === 'TOP_DEALS_COUNT' && !(Number(form.usersCount) > 0)) {
    return 'Укажите количество пользователей';
  }
  if (!plainText(form.text).trim()) return 'Введите текст сообщения';
  if (!now && form.dates.length === 0 && form.dailyTimes.length === 0) return 'Добавьте хотя бы одну дату';
  return null;
}

function toFormData(form, now) {
  const body = new FormData();
  body.append(
    'request',
    JSON.stringify({
      receiveCondition: form.receiveCondition,
      usersCount: form.receiveCondition === 'TOP_DEALS_COUNT' ? Number(form.usersCount) : null,
      text: form.text,
      buttons: form.buttons,
      dates: now ? [] : form.dates,
      dailyTimes: now ? [] : form.dailyTimes,
    }),
  );
  if (form.image) body.append('image', form.image);
  return body;
}

export default function CreateForm({ buttonTypes, showToast }) {
  const [form, setForm] = useState(EMPTY);
  const [imageUrl, setImageUrl] = useState(null);
  const [submitting, setSubmitting] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const fileInput = useRef(null);

  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    if (!form.image) {
      setImageUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(form.image);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.image]);

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      showToast('Картинка должна быть в формате JPG или PNG', 'error');
    } else if (file.size > MAX_IMAGE_SIZE) {
      showToast('Картинка не должна быть больше 10 МБ', 'error');
    } else {
      set({ image: file });
    }
  };

  const isValid = (now) => {
    const message = validate(form, now);
    if (message) showToast(message, 'error');
    return !message;
  };

  const askToSendNow = () => {
    if (isValid(true)) setConfirming(true);
  };

  const submit = async (now) => {
    setConfirming(false);
    if (!isValid(now)) return;
    setSubmitting(now ? 'now' : 'schedule');
    try {
      await request(now ? `${API}/now` : API, { method: 'POST', body: toFormData(form, now) });
      setForm(EMPTY);
      showToast(now ? 'Рассылка отправляется' : 'Рассылка запланирована', 'success');
    } catch (e) {
      showToast(e.message || 'Не удалось сохранить рассылку', 'error');
    } finally {
      setSubmitting(null);
    }
  };

  const icon = (name, fallback) => `fa-solid ${submitting === name ? 'fa-spinner fa-spin' : fallback}`;

  return (
    <div className="create">
      <div className="column">
        <Section icon="fa-users" title="Получатели" hint="Выберите, кому будет отправлено сообщение">
          <select
            className="input"
            aria-label="Получатели"
            value={form.receiveCondition}
            onChange={(e) => set({ receiveCondition: e.target.value })}
          >
            {Object.entries(RECEIVERS).map(([name, receiver]) => (
              <option key={name} value={name}>
                {receiver.option}
              </option>
            ))}
          </select>
          {form.receiveCondition === 'TOP_DEALS_COUNT' && (
            <label className="field">
              <span>Количество пользователей</span>
              <input
                className="input"
                inputMode="numeric"
                maxLength={9}
                placeholder="Например: 100"
                value={form.usersCount}
                onChange={(e) => set({ usersCount: e.target.value.replace(/\D/g, '') })}
              />
            </label>
          )}
        </Section>

        <Section icon="fa-message" title="Текст сообщения" hint="Используйте форматирование для выделения важных деталей">
          <TextEditor value={form.text} onChange={(text) => set({ text })} />
        </Section>

        <Section icon="fa-image" title="Вложение" hint="Можно прикрепить только одну картинку JPG или PNG до 10 МБ">
          <div className="attachment">
            <button type="button" className="upload" onClick={() => fileInput.current?.click()}>
              {imageUrl ? (
                <img src={imageUrl} alt="Вложение" />
              ) : (
                <>
                  <i className="fa-solid fa-plus" />
                  <span>Загрузить</span>
                </>
              )}
            </button>
            {form.image && (
              <button type="button" className="btn" onClick={() => set({ image: null })}>
                <i className="fa-regular fa-trash-can" />
                Убрать
              </button>
            )}
            <input ref={fileInput} type="file" hidden accept={IMAGE_TYPES.join(',')} onChange={pickImage} />
          </div>
        </Section>

        <Buttons buttons={form.buttons} types={buttonTypes} onChange={(buttons) => set({ buttons })} />
      </div>

      <div className="column side">
        <Section icon="fa-eye" title="Предпросмотр">
          <Preview text={form.text} imageUrl={imageUrl} buttons={form.buttons} />
        </Section>

        <Schedule dates={form.dates} dailyTimes={form.dailyTimes} onChange={set} showToast={showToast} />

        <div className="actions">
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={Boolean(submitting)}
            onClick={() => submit(false)}
          >
            <i className={icon('schedule', 'fa-circle-play')} />
            Запустить рассылку
          </button>
          <button type="button" className="btn btn-block" disabled={Boolean(submitting)} onClick={askToSendNow}>
            <i className={icon('now', 'fa-bolt')} />
            Отправить сейчас
          </button>
        </div>
      </div>

      {confirming && (
        <Modal
          title="Отправить сейчас?"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                Отмена
              </button>
              <button type="button" className="btn btn-primary" onClick={() => submit(true)}>
                Отправить
              </button>
            </>
          }
        >
          {form.receiveCondition === 'TOP_DEALS_COUNT'
            ? `Сообщение сразу уйдёт пользователям из топа по сделкам: ${form.usersCount}.`
            : 'Сообщение сразу уйдёт всем пользователям.'}
        </Modal>
      )}
    </div>
  );
}
