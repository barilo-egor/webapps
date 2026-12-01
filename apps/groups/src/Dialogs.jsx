import { useState } from 'react';
import { ASSIGNABLE_TYPES, groupName, typeLabel } from './format.js';
import { FormModal } from './ui.jsx';

export function AssignDialog({ group, busy, onClose, onSubmit }) {
  const [type, setType] = useState(null);

  return (
    <FormModal
      title="Назначить группу"
      busy={busy}
      submitText="Назначить"
      submitDisabled={!type}
      onClose={onClose}
      onSubmit={() => onSubmit(type)}
    >
      <p className="long">{groupName(group)}</p>
      <div className="options">
        {ASSIGNABLE_TYPES.map((item) => (
          <label key={item} className="option">
            <input type="radio" name="type" checked={type === item} onChange={() => setType(item)} />
            <span>{typeLabel(item)}</span>
          </label>
        ))}
      </div>
      <p className="dim">Прежняя группа с этим назначением станет непривязанной. Бот напишет в новую группу.</p>
      <p className="dim">Для привязки группы как группы споров используйте веб-апп «Мерчанты».</p>
    </FormModal>
  );
}

export function UnassignDialog({ group, busy, onClose, onSubmit }) {
  return (
    <FormModal
      title="Снять назначение"
      busy={busy}
      submitText="Снять"
      danger
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <p className="long">
        «{groupName(group)}» перестанет быть группой «{typeLabel(group.type)}».
      </p>
    </FormModal>
  );
}

export function IgnoreDialog({ groups, busy, onClose, onSubmit }) {
  return (
    <FormModal
      title="Добавить в игнор"
      busy={busy}
      submitText="В игнор"
      danger
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <ul className="names">
        {groups.map((group) => (
          <li key={group.pid} className="long">
            {groupName(group)}
          </li>
        ))}
      </ul>
      <p className="dim">Группы пропадут из списков. Вернуть их можно на вкладке «Игнор».</p>
    </FormModal>
  );
}
