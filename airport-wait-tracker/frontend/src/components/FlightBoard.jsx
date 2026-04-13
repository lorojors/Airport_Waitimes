import { useState } from 'react';
import { useFlights } from '../hooks/useFlights';
import styles from './FlightBoard.module.css';

const STATUS = {
  scheduled: { label: 'ON TIME',   color: 'var(--accent-3)', bg: 'var(--green-bg)'  },
  active:    { label: 'DEPARTED',  color: '#58a6ff',          bg: 'rgba(88,166,255,0.1)' },
  landed:    { label: 'LANDED',    color: 'var(--text-2)',    bg: 'var(--bg-4)'      },
  delayed:   { label: 'DELAYED',   color: 'var(--accent)',    bg: 'var(--accent-dim)' },
  cancelled: { label: 'CANCELLED', color: 'var(--accent-2)',  bg: 'var(--red-bg)'   },
};

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function FlightRow({ flight, isArrival }) {
  const st = STATUS[flight.status] ?? STATUS.scheduled;
  return (
    <tr className={styles.row}>
      <td className={styles.td}>
        <span className={styles.flightNum}>{flight.flightNumber}</span>
      </td>
      <td className={styles.td}>
        <span className={styles.airline}>{flight.airline}</span>
      </td>
      <td className={styles.td}>
        <span className={styles.airport}>{isArrival ? flight.origin : flight.destination}</span>
      </td>
      <td className={styles.td}>
        <span className={styles.time}>{fmt(flight.scheduled)}</span>
        {flight.status === 'delayed' && flight.estimated && (
          <span className={styles.newTime}>{fmt(flight.estimated)}</span>
        )}
      </td>
      <td className={styles.td}>
        <span className={styles.gate}>{flight.terminal ?? '—'} · {flight.gate ?? '—'}</span>
      </td>
      <td className={styles.td}>
        <span className={styles.statusPill} style={{ color: st.color, background: st.bg }}>
          {st.label}{flight.status === 'delayed' && flight.delay ? ` +${flight.delay}m` : ''}
        </span>
      </td>
    </tr>
  );
}

export default function FlightBoard({ airportCode, type }) {
  const flightType = type === 'arrivals' ? 'arrivals' : 'departures';
  const isArrival = flightType === 'arrivals';
  const { data, loading } = useFlights(airportCode, flightType);
  const [filter, setFilter] = useState('');

  if (type === 'connections') {
    return (
      <div className={styles.notice}>
        Connection times vary by terminal — allow minimum 45 min for domestic, 90 min for international connections.
      </div>
    );
  }

  const flights = data?.flights ?? [];
  const filtered = filter
    ? flights.filter(f =>
        f.flightNumber?.toLowerCase().includes(filter.toLowerCase()) ||
        f.airline?.toLowerCase().includes(filter.toLowerCase()) ||
        (isArrival ? f.origin : f.destination)?.toLowerCase().includes(filter.toLowerCase())
      )
    : flights;

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            type="search" placeholder="Filter by flight, airline, destination…"
            value={filter} onChange={e => setFilter(e.target.value)}
            className={styles.filterInput} aria-label="Filter flights"
          />
        </div>
        <div className={styles.toolbarRight}>
          {data?.source === 'simulated' && <span className={styles.simTag}>SIMULATED DATA</span>}
          <span className={styles.count}>{filtered.length} FLIGHTS</span>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table} aria-label={`${flightType} board`}>
          <thead>
            <tr className={styles.headRow}>
              {['Flight', 'Airline', isArrival ? 'Origin' : 'Destination', 'Time', 'Terminal · Gate', 'Status'].map(h => (
                <th key={h} className={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? [...Array(8)].map((_, i) => (
                  <tr key={i} className={styles.row} aria-hidden="true">
                    {[...Array(6)].map((_, j) => (
                      <td key={j} className={styles.td}>
                        <div className={`skeleton ${styles.skelCell}`} style={{ width: ['60px','100px','50px','50px','80px','70px'][j] }} />
                      </td>
                    ))}
                  </tr>
                ))
              : filtered.map((f, i) => <FlightRow key={`${f.flightNumber}${i}`} flight={f} isArrival={isArrival} />)
            }
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div className={styles.empty}>No flights match your filter.</div>
        )}
      </div>
    </div>
  );
}
