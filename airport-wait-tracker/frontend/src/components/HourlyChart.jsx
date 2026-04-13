import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import styles from './HourlyChart.module.css';

function barColor(wait) {
  if (wait <= 15) return '#3de8a0';
  if (wait <= 30) return '#e8c547';
  return '#e84c3d';
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className={styles.tooltip}>
      <span className={styles.tooltipHour}>{d.label}</span>
      <span className={styles.tooltipVal}>{d.estimatedWaitMinutes}<span style={{fontSize:12,color:'var(--text-2)',fontFamily:'var(--font-cond)',marginLeft:3}}>MIN</span></span>
    </div>
  );
}

export default function HourlyChart({ data, loading }) {
  if (loading || !data) return <div className={`skeleton ${styles.skeleton}`} aria-hidden="true" />;
  return (
    <div className={styles.wrap}>
      <ResponsiveContainer width="100%" height={110}>
        <BarChart data={data} margin={{ top: 4, right: 0, left: -32, bottom: 0 }} barCategoryGap="18%">
          <XAxis dataKey="label"
            tick={{ fill: '#554f46', fontSize: 10, fontFamily: 'Barlow Condensed', fontWeight: 600, letterSpacing: '0.06em' }}
            tickLine={false} axisLine={false} interval={2} />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(232,197,71,0.06)' }} />
          <Bar dataKey="estimatedWaitMinutes" radius={[2, 2, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i}
                fill={barColor(entry.estimatedWaitMinutes)}
                opacity={entry.isCurrent ? 1 : 0.4}
                stroke={entry.isCurrent ? '#e8c547' : 'none'}
                strokeWidth={entry.isCurrent ? 1 : 0}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className={styles.legend}>
        <span><span className={styles.dot} style={{background:'#3de8a0'}} /> Under 15 min</span>
        <span><span className={styles.dot} style={{background:'#e8c547'}} /> 15–30 min</span>
        <span><span className={styles.dot} style={{background:'#e84c3d'}} /> Over 30 min</span>
        <span className={styles.currentNote}>▮ = current hour</span>
      </div>
    </div>
  );
}
