require('dotenv').config();
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const waitTimesRouter = require('./routes/waitTimes');
const flightsRouter = require('./routes/flights');
const weatherRouter = require('./routes/weather');
const airportsRouter = require('./routes/airports');
const { startLiveUpdates } = require('./services/liveUpdateService');
const { getBudgetStatus } = require('./services/apiBudget');

const app = express();
const server = http.createServer(app);

// WebSocket server for live wait time pushes
const wss = new WebSocket.Server({ server, path: '/ws' });

// Middleware
app.use(helmet());
app.use(cors({
  origin: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(','),
  methods: ['GET'],
}));
app.use(express.json());

// Global rate limit — 200 requests per 15 min per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// Stricter limit on expensive endpoints — 30 per 15 min per IP
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded on this endpoint.' },
});
app.use('/api/flights', strictLimiter);
app.use('/api/weather', strictLimiter);

// Routes
app.use('/api/wait-times', waitTimesRouter);
app.use('/api/flights', flightsRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/airports', airportsRouter);

// Health check — includes API budget status
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    apiBudget: getBudgetStatus(),
  });
});

// WebSocket connection handling
const clients = new Map(); // airportCode -> Set of ws clients

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const airport = url.searchParams.get('airport') || 'JFK';

  if (!clients.has(airport)) clients.set(airport, new Set());
  clients.get(airport).add(ws);

  ws.send(JSON.stringify({ type: 'connected', airport, timestamp: new Date().toISOString() }));

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg);
      // Client can switch airports without reconnecting
      if (data.type === 'subscribe' && data.airport) {
        clients.forEach((set) => set.delete(ws));
        const code = data.airport;
        if (!clients.has(code)) clients.set(code, new Set());
        clients.get(code).add(ws);
        ws.send(JSON.stringify({ type: 'subscribed', airport: code }));
      }
    } catch (_) {}
  });

  ws.on('close', () => {
    clients.forEach((set) => set.delete(ws));
  });
});

// Broadcast wait time updates to subscribed clients
function broadcast(airportCode, data) {
  const set = clients.get(airportCode);
  if (!set) return;
  const payload = JSON.stringify({ type: 'waitTimeUpdate', airport: airportCode, data, timestamp: new Date().toISOString() });
  set.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(payload);
  });
}

// Start polling external APIs and broadcasting updates
// Pass a function that returns the set of airports with active WS clients
startLiveUpdates(broadcast, () => new Set(clients.keys()));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Airport Wait Tracker API running on port ${PORT}`);
  console.log(`WebSocket server ready at ws://localhost:${PORT}/ws`);
});

module.exports = { app, broadcast };
