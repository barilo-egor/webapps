import { useState } from 'react';
import { FormModal } from './ui.jsx';

export default function ManualWithdrawalModal({ deals, totalAmount, busy, onClose, onSubmit, showToast }) {
  const [copied, setCopied] = useState(false);
  const rows = deals.map((deal) => `${deal.address},${deal.amount}`).join('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rows);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Не удалось скопировать. Выделите текст и скопируйте вручную', 'error');
    }
  };

  return (
    <FormModal
      title="Ручной вывод"
      onClose={onClose}
      onSubmit={onSubmit}
      busy={busy}
      submitText="Подтвердить вывод"
    >
      <div>
        Вы собираетесь подтвердить и вручную вывести все <b>{deals.length}</b> сделок из пула на общую сумму{' '}
        <b>{totalAmount} BTC</b>.
      </div>
      <div className="field">
        <span>Строки для вывода</span>
        <textarea className="rows" readOnly value={rows} rows={Math.min(Math.max(deals.length, 3), 8)} />
      </div>
      <button type="button" className="btn" onClick={copy}>
        <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`} />
        {copied ? 'Скопировано' : 'Копировать'}
      </button>
    </FormModal>
  );
}
