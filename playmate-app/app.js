'use strict';
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- In-memory store (seeded) ----------
let nextGameId = 9;
let nextBookingId = 1;

// Sample/demo facilities & prices for the demo — verify real prices with the venue.
const courts = [
  // Nagpur
  { id: 1, name: 'Wings Arena', sport: 'football', city: 'Nagpur', area: 'Nagpur', pricePerHour: 1200, surface: 'Artificial turf', slots: ['06:00', '08:00', '17:00', '19:00', '21:00'] },
  { id: 2, name: 'Ghate Turf', sport: 'cricket', city: 'Nagpur', area: 'Nagpur', pricePerHour: 1000, surface: 'Box turf', slots: ['07:00', '16:00', '18:00', '20:00'] },
  { id: 3, name: 'Joggers Park', sport: 'badminton', city: 'Nagpur', area: 'Civil Lines, Nagpur', pricePerHour: 300, surface: 'Outdoor court', slots: ['06:00', '07:00', '17:00', '18:00'] },
  { id: 4, name: 'Wings Arena Badminton', sport: 'badminton', city: 'Nagpur', area: 'Nagpur', pricePerHour: 400, surface: 'Indoor court', slots: ['06:00', '18:00', '19:00', '20:00'] },
  // Pune
  { id: 5, name: 'Arena Turf Karve Nagar', sport: 'football', city: 'Pune', area: 'Karve Nagar, Pune', pricePerHour: 1200, surface: 'Artificial turf', slots: ['06:00', '08:00', '17:00', '19:00', '21:00'] },
  { id: 6, name: 'Smash Badminton Hall', sport: 'badminton', city: 'Pune', area: 'Kothrud, Pune', pricePerHour: 400, surface: 'Wooden court', slots: ['06:00', '07:00', '18:00', '19:00', '20:00'] },
  { id: 7, name: 'Box Cricket Zone', sport: 'cricket', city: 'Pune', area: 'Wakad, Pune', pricePerHour: 1000, surface: 'Box turf', slots: ['07:00', '16:00', '18:00', '20:00'] },
  // Mumbai
  { id: 8, name: 'Andheri Sports Turf', sport: 'football', city: 'Mumbai', area: 'Andheri, Mumbai', pricePerHour: 1800, surface: 'Artificial turf', slots: ['06:00', '17:00', '19:00', '21:00'] },
  { id: 9, name: 'Powai Box Cricket', sport: 'cricket', city: 'Mumbai', area: 'Powai, Mumbai', pricePerHour: 1400, surface: 'Box turf', slots: ['07:00', '18:00', '20:00'] },
  { id: 10, name: 'Bandra Badminton Club', sport: 'badminton', city: 'Mumbai', area: 'Bandra, Mumbai', pricePerHour: 600, surface: 'Wooden court', slots: ['06:00', '07:00', '18:00', '19:00'] },
  // Bengaluru
  { id: 11, name: 'Play Arena Sarjapur', sport: 'football', city: 'Bengaluru', area: 'Sarjapur, Bengaluru', pricePerHour: 1500, surface: 'Artificial turf', slots: ['06:00', '17:00', '19:00', '21:00'] },
  { id: 12, name: 'Koramangala Box Cricket', sport: 'cricket', city: 'Bengaluru', area: 'Koramangala, Bengaluru', pricePerHour: 1200, surface: 'Box turf', slots: ['07:00', '16:00', '18:00', '20:00'] },
  { id: 13, name: 'Indiranagar Badminton Arena', sport: 'badminton', city: 'Bengaluru', area: 'Indiranagar, Bengaluru', pricePerHour: 500, surface: 'Synthetic mat', slots: ['06:00', '18:00', '19:00', '20:00'] },
];

const games = [
  { id: 1, title: 'Sunday 5-a-side Football', sport: 'football', courtId: 1, date: '2026-12-13', time: '17:00', host: 'Arjun', maxPlayers: 10, players: ['Arjun', 'Rohan', 'Kabir', 'Vikram', 'Sahil', 'Nikhil'], level: 'Intermediate', pricePerPlayer: 120 },
  { id: 2, title: 'Morning Badminton Doubles', sport: 'badminton', courtId: 3, date: '2026-12-12', time: '06:00', host: 'Priya', maxPlayers: 4, players: ['Priya', 'Ananya'], level: 'Beginner friendly', pricePerPlayer: 100 },
  { id: 3, title: 'Box Cricket - 8 vs 8', sport: 'cricket', courtId: 2, date: '2026-12-13', time: '18:00', host: 'Sagar', maxPlayers: 16, players: ['Sagar', 'Om', 'Yash', 'Pranav', 'Aditya', 'Rahul', 'Kunal', 'Tejas', 'Varun', 'Ishan'], level: 'All levels', pricePerPlayer: 150 },
  { id: 4, title: 'Floodlight Football Night', sport: 'football', courtId: 5, date: '2026-12-12', time: '21:00', host: 'Dev', maxPlayers: 14, players: ['Dev', 'Manav', 'Rishi'], level: 'Advanced', pricePerPlayer: 200 },
  { id: 5, title: 'Badminton Singles Ladder', sport: 'badminton', courtId: 6, date: '2026-12-14', time: '18:00', host: 'Meera', maxPlayers: 2, players: ['Meera'], level: 'Intermediate', pricePerPlayer: 175 },
  { id: 6, title: 'Weekend Cricket Friendly', sport: 'cricket', courtId: 7, date: '2026-12-14', time: '06:00', host: 'Nilesh', maxPlayers: 22, players: ['Nilesh', 'Pravin', 'Sunil', 'Amit', 'Rajesh'], level: 'All levels', pricePerPlayer: 100 },
  { id: 7, title: 'Mumbai Turf Football', sport: 'football', courtId: 8, date: '2026-12-13', time: '19:00', host: 'Karan', maxPlayers: 12, players: ['Karan', 'Aman', 'Rohit', 'Sneha'], level: 'All levels', pricePerPlayer: 250 },
  { id: 8, title: 'Bengaluru Box Cricket', sport: 'cricket', courtId: 12, date: '2026-12-14', time: '18:00', host: 'Anil', maxPlayers: 16, players: ['Anil', 'Deepak', 'Manoj'], level: 'Intermediate', pricePerPlayer: 180 },
];

const bookings = [];

const courtById = (id) => courts.find((c) => c.id === Number(id));
const enrichGame = (g) => ({
  ...g,
  court: courtById(g.courtId) ? courtById(g.courtId).name : 'TBD',
  area: courtById(g.courtId) ? courtById(g.courtId).area : '',
  city: courtById(g.courtId) ? courtById(g.courtId).city : '',
  slotsLeft: g.maxPlayers - g.players.length,
  status: g.players.length >= g.maxPlayers ? 'FULL' : 'OPEN',
});

// ---------- API ----------
app.get('/health', (req, res) => res.json({ status: 'ok', app: 'playmate', uptime: process.uptime() }));

app.get('/api/cities', (req, res) => res.json([...new Set(courts.map((c) => c.city))]));

app.get('/api/games', (req, res) => {
  const { sport, city } = req.query;
  let list = games.map(enrichGame);
  if (sport) list = list.filter((g) => g.sport === sport);
  if (city) list = list.filter((g) => g.city === city);
  res.json(list);
});

app.post('/api/games', (req, res) => {
  const { title, sport, courtId, date, time, host, maxPlayers, level, pricePerPlayer } = req.body || {};
  if (!title || !sport || !host || !date || !time) {
    return res.status(400).json({ error: 'title, sport, host, date and time are required' });
  }
  if (!['football', 'cricket', 'badminton'].includes(sport)) {
    return res.status(400).json({ error: 'sport must be football, cricket or badminton' });
  }
  const game = {
    id: nextGameId++, title, sport, courtId: Number(courtId) || null, date, time, host,
    maxPlayers: Math.max(2, Number(maxPlayers) || 10),
    players: [host],
    level: level || 'All levels',
    pricePerPlayer: Number(pricePerPlayer) || 0,
  };
  games.push(game);
  res.status(201).json(enrichGame(game));
});

app.post('/api/games/:id/join', (req, res) => {
  const game = games.find((g) => g.id === Number(req.params.id));
  if (!game) return res.status(404).json({ error: 'game not found' });
  const name = (req.body && req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'name is required' });
  if (game.players.includes(name)) return res.status(409).json({ error: 'already joined' });
  if (game.players.length >= game.maxPlayers) return res.status(409).json({ error: 'game is full' });
  game.players.push(name);
  res.json(enrichGame(game));
});

app.get('/api/courts', (req, res) => {
  const { sport, city } = req.query;
  let list = courts;
  if (sport) list = list.filter((c) => c.sport === sport);
  if (city) list = list.filter((c) => c.city === city);
  res.json(list);
});

app.post('/api/bookings', (req, res) => {
  const { courtId, date, slot, name } = req.body || {};
  const court = courtById(courtId);
  if (!court) return res.status(404).json({ error: 'court not found' });
  if (!date || !slot || !name) return res.status(400).json({ error: 'date, slot and name are required' });
  if (!court.slots.includes(slot)) return res.status(400).json({ error: 'slot not available for this court' });
  if (bookings.some((b) => b.courtId === court.id && b.date === date && b.slot === slot)) {
    return res.status(409).json({ error: 'court already booked for that slot' });
  }
  const booking = { id: nextBookingId++, courtId: court.id, court: court.name, sport: court.sport, city: court.city, area: court.area, date, slot, name, amount: court.pricePerHour, status: 'CONFIRMED' };
  bookings.push(booking);
  res.status(201).json(booking);
});

app.get('/api/bookings', (req, res) => {
  const { name } = req.query;
  res.json(name ? bookings.filter((b) => b.name === name) : bookings);
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

if (require.main === module) {
  app.listen(PORT, () => console.log(`PlayMate running on http://localhost:${PORT}`));
}
module.exports = app;
