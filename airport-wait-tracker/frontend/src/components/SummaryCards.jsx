import styles from './SummaryCards.module.css';

export default function SummaryCards({ avgWait, maxWait, congestion, loading }) {
  const congColor = congestion === 'high' ? 'var(--accent-2)' : congestion === 'moderate' ? 'var(--accent)' : 'var(--accent-3)';
  const congLabel = congestion ? congestion.toUpperCase() : '—';

  const cards = [
    { tag: 'Avg Wait', value: loading ? null : `${avgWait}`, unit: 'MIN', sub: 'across all checkpoints', color: 'var(--accent)' },
    { tag: 'Worst Wait', value: loading ? null : `${maxWait}`, unit: 'MIN', sub: 'longest single queue', color: maxWait > 40 ? 'var(--accent-2)' : maxWait > 20 ? 'var(--accent)' : 'var(--accent-3)' },
    { tag: 'Congestion', value: loading ? null : congLabel, unit: '', sub: 'overall airport level', color: congColor },
  ];

  return (
    <div className={styles.grid} role="region" aria-label="Wait time summary">
      {cards.map((c, i) => (
        <div key={i} className={`${styles.card} fade-up`} style={{ animationDelay: `${i * 80}ms` }}>
          <div className={styles.cardTop}>
            <span className={styles.cardTag}>{c.tag}</span>
            <span className={styles.cardAccentBar} style={{ background: c.color }} />
          </div>
          {loading
            ? <div className={`skeleton ${styles.valueSkeleton}`} />
            : (
              <div className={styles.valueRow}>
                <span className={styles.value} style={{ color: c.color }}>{c.value}</span>
                {c.unit && <span className={styles.unit}>{c.unit}</span>}
              </div>
            )
          }
          <p className={styles.sub}>{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
