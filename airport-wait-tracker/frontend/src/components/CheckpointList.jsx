import styles from './CheckpointList.module.css';

function getStatus(wait) {
  if (wait <= 15) return { label: 'LOW',      color: 'var(--accent-3)', bg: 'var(--green-bg)',  bar: '#3de8a0' };
  if (wait <= 30) return { label: 'MODERATE', color: 'var(--accent)',   bg: 'var(--accent-dim)', bar: '#e8c547' };
  return             { label: 'HIGH',     color: 'var(--accent-2)', bg: 'var(--red-bg)',    bar: '#e84c3d' };
}

const TYPE_ICONS = { security: '🛡', passport: '🛂', baggage: '🧳' };
const TREND = { increasing: { sym: '↑', color: 'var(--accent-2)' }, decreasing: { sym: '↓', color: 'var(--accent-3)' }, stable: { sym: '→', color: 'var(--text-3)' } };

export default function CheckpointList({ checkpoints, loading }) {
  if (loading) {
    return (
      <ul className={styles.list}>
        {[...Array(4)].map((_, i) => (
          <li key={i} className={`skeleton ${styles.skelCard}`} aria-hidden="true" />
        ))}
      </ul>
    );
  }
  if (!checkpoints.length) return <p className={styles.empty}>No checkpoint data available.</p>;

  return (
    <ul className={styles.list} role="list">
      {checkpoints.map((cp, i) => {
        const st = getStatus(cp.waitMinutes);
        const tr = TREND[cp.trend] ?? TREND.stable;
        const pct = Math.min(100, Math.round((cp.waitMinutes / 60) * 100));
        return (
          <li key={cp.id ?? i} className={`${styles.card} fade-up`} style={{ animationDelay: `${i * 60}ms` }}>
            {/* Left accent strip */}
            <div className={styles.strip} style={{ background: st.color }} />

            <div className={styles.iconCell}>
              <span className={styles.icon}>{TYPE_ICONS[cp.type] ?? TYPE_ICONS.security}</span>
            </div>

            <div className={styles.info}>
              <div className={styles.nameRow}>
                <span className={styles.name}>{cp.name}</span>
                {cp.lane && <span className={styles.lane}>{cp.lane}</span>}
              </div>
              {cp.lanesOpen != null && (
                <span className={styles.detail}>{cp.lanesOpen}/{cp.lanesTotal} lanes open</span>
              )}
              <div className={styles.barTrack} role="progressbar" aria-valuenow={cp.waitMinutes} aria-valuemin={0} aria-valuemax={60}>
                <div className={styles.barFill} style={{ width: `${pct}%`, background: st.bar }} />
              </div>
            </div>

            <div className={styles.right}>
              <div className={styles.waitBlock} style={{ background: st.bg }}>
                <span className={styles.waitNum} style={{ color: st.color }}>{cp.waitMinutes}</span>
                <span className={styles.waitUnit} style={{ color: st.color }}>MIN</span>
              </div>
              <div className={styles.statusRow}>
                <span className={styles.statusLabel} style={{ color: st.color }}>{st.label}</span>
                <span className={styles.trend} style={{ color: tr.color }}>{tr.sym}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
