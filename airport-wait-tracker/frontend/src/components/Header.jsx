import styles from './Header.module.css';

export default function Header({ airport }) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase();

  return (
    <header className={styles.header}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <div className={styles.topInner}>
          <span className={styles.topDate}>{dateStr}</span>
          <div className={styles.topRight}>
            <span className={styles.livePill}>
              <span className={styles.liveDot} />
              LIVE UPDATES
            </span>
          </div>
        </div>
      </div>

      {/* Masthead */}
      <div className={styles.masthead}>
        <div className={styles.mastheadInner}>
          <div className={styles.brandBlock}>
            <div className={styles.brandAccent}>✈</div>
            <div>
              <h1 className={styles.brandName}>AIRWAIT</h1>
              <p className={styles.brandTagline}>Real-time airport intelligence</p>
            </div>
          </div>
          <div className={styles.airportBadge}>
            <span className={styles.airportCode}>{airport.code}</span>
            <div className={styles.airportInfo}>
              <span className={styles.airportName}>{airport.name}</span>
              <span className={styles.airportCity}>{airport.city}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Ticker */}
      <div className={styles.tickerBar} aria-label="News ticker">
        <span className={styles.tickerLabel}>LIVE</span>
        <div className={styles.tickerTrack}>
          <span className={styles.tickerText}>
            Security wait times updated every 2 minutes &nbsp;·&nbsp;
            TSA PreCheck lanes open at all major terminals &nbsp;·&nbsp;
            Check wait times before heading to the airport &nbsp;·&nbsp;
            Mobile Passport app available at select international airports &nbsp;·&nbsp;
            CLEAR biometric lanes reduce wait times by up to 80% &nbsp;·&nbsp;
          </span>
        </div>
      </div>
    </header>
  );
}
