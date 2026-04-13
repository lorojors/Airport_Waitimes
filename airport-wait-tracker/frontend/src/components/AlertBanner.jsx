import styles from './AlertBanner.module.css';

const TYPES = {
  error:   { color: 'var(--accent-2)', border: '#e84c3d', tag: 'ALERT'  },
  info:    { color: '#58a6ff',          border: '#58a6ff', tag: 'INFO'   },
  warning: { color: 'var(--accent)',    border: '#e8c547', tag: 'NOTICE' },
};

export default function AlertBanner({ type = 'info', children }) {
  const s = TYPES[type] ?? TYPES.info;
  return (
    <div className={styles.banner} role="alert" style={{ borderLeftColor: s.border }}>
      <span className={styles.tag} style={{ background: s.border }}>{s.tag}</span>
      <span className={styles.text}>{children}</span>
    </div>
  );
}
