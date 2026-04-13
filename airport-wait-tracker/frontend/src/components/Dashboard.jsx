import { useState } from 'react';
import { useWaitTimes } from '../hooks/useWaitTimes';
import { useWeather } from '../hooks/useWeather';
import SummaryCards from './SummaryCards';
import CheckpointList from './CheckpointList';
import HourlyChart from './HourlyChart';
import FlightBoard from './FlightBoard';
import WeatherBar from './WeatherBar';
import AlertBanner from './AlertBanner';
import styles from './Dashboard.module.css';

const TABS = [
  { id: 'departures', label: 'Departures' },
  { id: 'arrivals',   label: 'Arrivals'   },
  { id: 'connections',label: 'Connections'},
];

export default function Dashboard({ airportCode }) {
  const { data, loading, error, lastUpdated, isLive, refresh } = useWaitTimes(airportCode);
  const { data: weather } = useWeather(airportCode);
  const [tab, setTab] = useState('departures');

  const checkpoints = data?.checkpoints ?? [];
  const maxWait  = checkpoints.length ? Math.max(...checkpoints.map(c => c.waitMinutes)) : 0;
  const avgWait  = checkpoints.length ? Math.round(checkpoints.reduce((s,c) => s + c.waitMinutes, 0) / checkpoints.length) : 0;

  function formatUpdated(date) {
    if (!date) return 'Connecting…';
    const sec = Math.round((Date.now() - date.getTime()) / 1000);
    if (sec < 10) return 'Just now';
    if (sec < 60) return `${sec}s ago`;
    return `${Math.round(sec / 60)}m ago`;
  }

  return (
    <div className={styles.dashboard}>

      {/* Weather strip */}
      {weather && <WeatherBar weather={weather} />}

      {/* Alerts */}
      {error && <AlertBanner type="error">Could not reach API — showing last known data. {error}</AlertBanner>}
      {data?.note && <AlertBanner type="info">{data.note}</AlertBanner>}

      {/* Status bar */}
      <div className={styles.statusBar}>
        <div className={styles.statusLeft}>
          <span className={`${styles.dot} ${isLive ? styles.dotGreen : styles.dotAmber}`} />
          <span className={styles.statusText}>
            {isLive ? 'LIVE' : 'POLLING'} · Updated {formatUpdated(lastUpdated)}
          </span>
          {data?.source === 'simulated' && (
            <span className={styles.simBadge}>SIMULATED</span>
          )}
        </div>
        <button className={styles.refreshBtn} onClick={refresh} disabled={loading}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            style={{ transform: loading ? 'rotate(360deg)' : 'none', transition: 'transform 0.5s' }}>
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
          </svg>
          REFRESH
        </button>
      </div>

      {/* Two-column layout: summary + checkpoints left, chart right */}
      <div className={styles.mainGrid}>
        <div className={styles.leftCol}>

          {/* Section: Summary */}
          <div className={styles.section}>
            <div className={styles.sectionHead}>
              <hr className="rule" />
              <span className="label-tag">Overview</span>
            </div>
            <SummaryCards avgWait={avgWait} maxWait={maxWait} congestion={data?.congestionLevel} loading={loading} />
          </div>

          {/* Section: Checkpoints */}
          <div className={styles.section}>
            <div className={styles.sectionHead}>
              <hr className="rule" />
              <span className="label-tag">Security Checkpoints</span>
            </div>
            <CheckpointList checkpoints={checkpoints} loading={loading} />
          </div>

        </div>

        <div className={styles.rightCol}>
          {/* Section: Hourly trend */}
          <div className={styles.section}>
            <div className={styles.sectionHead}>
              <hr className="rule" />
              <span className="label-tag">Today's Security Trend</span>
            </div>
            <HourlyChart data={data?.hourlyForecast} loading={loading} />
          </div>

          {/* Quick tips box */}
          <div className={styles.tipsBox}>
            <p className={styles.tipsTitle}>PRO TIPS</p>
            <ul className={styles.tipsList}>
              <li>Arrive 2 hrs early for domestic, 3 hrs for international</li>
              <li>Use TSA PreCheck or CLEAR to skip standard lanes</li>
              <li>Check wait times again 30 min before departure</li>
              <li>Mobile Passport app can cut customs queues by 60%</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Section: Flight board */}
      <div className={styles.section}>
        <div className={styles.sectionHead}>
          <hr className="rule" />
          <div className={styles.tabRow}>
            <span className="label-tag">Flight Board</span>
            <div className={styles.tabs} role="tablist">
              {TABS.map(t => (
                <button key={t.id} role="tab" aria-selected={tab === t.id}
                  className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
                  onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <FlightBoard airportCode={airportCode} type={tab} />
      </div>

    </div>
  );
}
