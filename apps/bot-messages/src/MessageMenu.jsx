import { useMemo, useState } from 'react';

function groupBySection(items) {
  const sections = [];
  const byKey = new Map();
  items.forEach((item) => {
    let section = byKey.get(item.section);
    if (!section) {
      section = { key: item.section, name: item.sectionName, items: [] };
      byKey.set(item.section, section);
      sections.push(section);
    }
    section.items.push(item);
  });
  return sections;
}

export default function MessageMenu({ items, selected, onSelect }) {
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState(() => new Set());

  const query = search.trim().toLowerCase();

  const sections = useMemo(() => {
    const filtered = query
      ? items.filter(
          (item) =>
            item.description.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
        )
      : items;
    return groupBySection(filtered);
  }, [items, query]);

  const toggle = (key) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <aside className="card menu">
      <div className="menu-search">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          className="control"
          placeholder="Поиск по названию"
          aria-label="Поиск по названию"
          maxLength={100}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="menu-list">
        {sections.length === 0 && <div className="menu-empty">Ничего не найдено</div>}
        {sections.map((section) => {
          const open = Boolean(query) || !collapsed.has(section.key);
          return (
            <section key={section.key} className="menu-section">
              <button type="button" className="menu-section-head" onClick={() => toggle(section.key)}>
                <i className={`fa-solid fa-chevron-${open ? 'down' : 'right'}`} />
                <span className="menu-section-name">{section.name}</span>
                <span className="count">{section.items.length}</span>
              </button>
              {open &&
                section.items.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`menu-item${item.name === selected ? ' active' : ''}`}
                    onClick={() => onSelect(item.name)}
                  >
                    <span className={`dot${item.custom ? ' on' : ''}`} title={item.custom ? 'Задан свой текст' : ''} />
                    <span className="menu-item-text">
                      <span className="menu-item-title">{item.description}</span>
                      <span className="menu-item-code mono">{item.name}</span>
                    </span>
                  </button>
                ))}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
