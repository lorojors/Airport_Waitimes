import { useState } from 'react';
import Header from './components/Header';
import AirportSearch from './components/AirportSearch';
import Dashboard from './components/Dashboard';
import styles from './App.module.css';

const AIRPORTS = [
  { code: 'JFK', name: 'John F. Kennedy International', city: 'New York' },
  { code: 'LAX', name: 'Los Angeles International',     city: 'Los Angeles' },
  { code: 'ORD', name: "O'Hare International",          city: 'Chicago' },
  { code: 'ATL', name: 'Hartsfield-Jackson',            city: 'Atlanta' },
  { code: 'LHR', name: 'Heathrow',                      city: 'London' },
  { code: 'CDG', name: 'Charles de Gaulle',             city: 'Paris' },
  { code: 'DXB', name: 'Dubai International',           city: 'Dubai' },
  { code: 'SFO', name: 'San Francisco International',   city: 'San Francisco' },
  { code: 'MIA', name: 'Miami International',           city: 'Miami' },
  { code: 'SEA', name: 'Seattle-Tacoma',                city: 'Seattle' },
];

export default function App() {
  const [selectedAirport, setSelectedAirport] = useState(AIRPORTS[0]);

  return (
    <div className={styles.app}>
      <Header airport={selectedAirport} />
      <AirportSearch airports={AIRPORTS} selected={selectedAirport} onSelect={setSelectedAirport} />

      <main className={styles.main}>
        <div className={styles.container}>
          <Dashboard airportCode={selectedAirport.code} />
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <span className={styles.footerLogo}>AIRWAIT</span>
            <span className={styles.footerTagline}>Real-time airport intelligence</span>
          </div>
          <div className={styles.footerMeta}>
            <span>Wait times update every 2 minutes</span>
            <span className={styles.footerSep}>·</span>
            <span>Data may vary from actual conditions</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
