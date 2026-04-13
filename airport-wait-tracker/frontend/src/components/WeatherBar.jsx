import styles from './WeatherBar.module.css';

const RISK = {
  low:      { label: 'LOW DELAY RISK',      color: 'var(--accent-3)' },
  moderate: { label: 'MODERATE DELAY RISK', color: 'var(--accent)'   },
  high:     { label: 'HIGH DELAY RISK',      color: 'var(--accent-2)' },
};

export default function WeatherBar({ weather }) {
  if (!weather || weather.error) return null;
  const risk = RISK[weather.delayRisk] ?? RISK.low;

  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        <span className={styles.city}>{weather.city}</span>
        <span className={styles.sep}>·</span>
        <span className={styles.desc}>{weather.description}</span>
        <span className={styles.sep}>·</span>
        <span className={styles.temp}>{weather.tempC}°C / {weather.tempF}°F</span>
        <span className={styles.sep}>·</span>
        <span className={styles.wind}>Wind {weather.windKph} km/h</span>
        <span className={styles.sep}>·</span>
        <span className={styles.humidity}>Humidity {weather.humidity}%</span>
      </div>
      <div className={styles.right}>
        <span className={styles.riskLabel} style={{ color: risk.color }}>
          {risk.label}
        </span>
        {weather.source === 'simulated' && (
          <span className={styles.simTag}>SIMULATED</span>
        )}
      </div>
    </div>
  );
}
