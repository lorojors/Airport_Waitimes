import { useState } from 'react';
import styles from './AirportSearch.module.css';

export default function AirportSearch({ airports, selected, onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const filtered = airports.filter(a =>
    !query ||
    a.code.toLowerCase().includes(query.toLowerCase()) ||
    a.name.toLowerCase().includes(query.toLowerCase()) ||
    a.city.toLowerCase().includes(query.toLowerCase())
  );

  function pick(airport) { onSelect(airport); setQuery(''); setOpen(false); }

  return (
    <nav className={styles.nav} aria-label="Airport selection">
      <div className={styles.inner}>
        <div className={styles.label}>
          <span className="label-tag">Select Airport</span>
        </div>
        <div className={styles.pills}>
          {airports.map(a => (
            <button
              key={a.code}
              className={`${styles.pill} ${selected.code === a.code ? styles.active : ''}`}
              onClick={() => onSelect(a)}
            >
              <span className={styles.pillCode}>{a.code}</span>
              <span className={styles.pillCity}>{a.city}</span>
            </button>
          ))}
          <div className={styles.searchWrap}>
            <button className={styles.searchBtn} onClick={() => setOpen(v => !v)} aria-label="Search airports">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              SEARCH
            </button>
            {open && (
              <div className={styles.dropdown}>
                <input autoFocus type="text" placeholder="Airport, city or code…"
                  value={query} onChange={e => setQuery(e.target.value)} className={styles.input} />
                <ul className={styles.list} role="listbox">
                  {filtered.map(a => (
                    <li key={a.code} role="option" aria-selected={selected.code === a.code}>
                      <button className={styles.option} onClick={() => pick(a)}>
                        <span className={styles.optCode}>{a.code}</span>
                        <span className={styles.optName}>{a.name}</span>
                        <span className={styles.optCity}>{a.city}</span>
                      </button>
                    </li>
                  ))}
                  {filtered.length === 0 && <li className={styles.empty}>No airports found</li>}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
