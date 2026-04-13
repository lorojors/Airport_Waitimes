# AirWait — Live Airport Wait Times

Real-time security checkpoint wait times for major airports worldwide.  
Built with React + Vite (frontend) and Node.js + Express + WebSockets (backend).

---

## Features

- **Live wait times** — WebSocket push updates every 2 minutes
- **10 major airports** — JFK, LAX, ORD, ATL, LHR, CDG, DXB, SFO, MIA, SEA
- **All checkpoints** — Security, TSA PreCheck / Fast Track, CLEAR, Passport Control, Baggage Claim
- **Hourly trend chart** — see when queues peak throughout the day
- **Flight board** — live departures and arrivals with delay status
- **Weather** — conditions and delay risk for each airport
- **Graceful fallback** — realistic time-of-day simulation when API keys are absent

---

## Project Structure

```
airport-wait-tracker/
├── backend/
│   ├── src/
│   │   ├── index.js               # Express server + WebSocket
│   │   ├── routes/
│   │   │   ├── waitTimes.js       # GET /api/wait-times/:code
│   │   │   ├── flights.js         # GET /api/flights/:code/departures|arrivals
│   │   │   ├── weather.js         # GET /api/weather/:code
│   │   │   └── airports.js        # GET /api/airports
│   │   ├── services/
│   │   │   ├── tsaService.js      # TSA API + simulation fallback
│   │   │   ├── flightService.js   # AviationStack / FlightAware
│   │   │   ├── weatherService.js  # OpenWeatherMap
│   │   │   ├── cacheService.js    # In-memory TTL cache
│   │   │   └── liveUpdateService.js # WebSocket broadcast loop
│   │   └── data/
│   │       └── airports.js        # Airport metadata
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── lib/api.js             # Typed API client
│   │   ├── hooks/
│   │   │   ├── useWaitTimes.js    # WebSocket + REST hook
│   │   │   ├── useFlights.js
│   │   │   └── useWeather.js
│   │   ├── components/
│   │   │   ├── Header
│   │   │   ├── AirportSearch
│   │   │   ├── Dashboard
│   │   │   ├── SummaryCards
│   │   │   ├── CheckpointList
│   │   │   ├── HourlyChart
│   │   │   ├── FlightBoard
│   │   │   ├── WeatherBar
│   │   │   └── AlertBanner
│   │   └── styles/global.css
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
└── docker-compose.yml
```

---

## Quick Start (Local Dev)

### 1. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure environment variables

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env.local
```

Edit `backend/.env` with your API keys (see below). The app works without keys using simulated data.

### 3. Run both servers

```bash
# Terminal 1 — backend
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## API Keys

The app works out of the box with simulated data. For real live data, add these keys:

| Service | Purpose | Signup | Free Tier |
|---------|---------|--------|-----------|
| **AviationStack** | Live flights + volume | [aviationstack.com](https://aviationstack.com) | 500 req/month |
| **FlightAware AeroAPI** | Flight schedules | [flightaware.com/commercial/aeroapi](https://flightaware.com/commercial/aeroapi/) | Pay-as-you-go |
| **OpenWeatherMap** | Airport weather | [openweathermap.org/api](https://openweathermap.org/api) | 1,000 req/day |
| **TSA API** | Official US wait times | Contact TSA directly | Government access |

> For international airports (LHR, CDG, DXB), each publishes its own wait-time API or data feed.  
> Heathrow: [api.heathrow.com](https://api.heathrow.com)  
> Dubai Airports: [developer.dubaiairports.ae](https://developer.dubaiairports.ae)

---

## Docker Deployment

```bash
# Copy and fill in .env
cp backend/.env.example backend/.env

# Build and run
docker-compose up --build
```

Frontend → [http://localhost:3000](http://localhost:3000)  
API → [http://localhost:3001](http://localhost:3001)

---

## API Reference

```
GET  /api/wait-times             — all airports
GET  /api/wait-times/:code       — single airport checkpoints
GET  /api/flights/:code/departures
GET  /api/flights/:code/arrivals
GET  /api/weather/:code
GET  /api/airports               — metadata list
GET  /api/airports/:code         — single airport metadata
GET  /health                     — service health check

WS   /ws?airport=JFK             — subscribe to live updates
```

---

## WebSocket Protocol

**Connect:** `ws://localhost:3001/ws?airport=JFK`

**Server → Client messages:**
```json
{ "type": "connected", "airport": "JFK" }
{ "type": "waitTimeUpdate", "airport": "JFK", "data": { ... }, "timestamp": "..." }
```

**Client → Server messages:**
```json
{ "type": "subscribe", "airport": "LAX" }
```

---

## Extending

- **Add an airport** — add to `backend/src/data/airports.js` and the `AIRPORT_COORDS` map in `tsaService.js`
- **Push notifications** — integrate Web Push API in the frontend service worker
- **Historical data** — replace `node-cache` with Redis and persist readings to PostgreSQL
- **Alert thresholds** — add user preferences to trigger email/SMS via Twilio/SendGrid when wait > N minutes
- **Mobile app** — the REST + WebSocket API is framework-agnostic; pair with React Native

---

## License

MIT
