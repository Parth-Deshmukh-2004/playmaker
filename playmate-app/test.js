'use strict';
// Smoke test: boots the app on a random port and checks key endpoints.
const app = require('./app');
const server = app.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  let failed = 0;
  const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; };
  try {
    const health = await (await fetch(`${base}/health`)).json();
    check('GET /health', health.status === 'ok');
    const games = await (await fetch(`${base}/api/games`)).json();
    check('GET /api/games returns seeded games', Array.isArray(games) && games.length >= 6);
    const courts = await (await fetch(`${base}/api/courts?sport=football`)).json();
    check('GET /api/courts?sport=football', courts.length >= 4);
    const nagpur = await (await fetch(`${base}/api/courts?city=Nagpur`)).json();
    check('GET /api/courts?city=Nagpur has Wings Arena/Ghate Turf/Joggers Park',
      ['Wings Arena','Ghate Turf','Joggers Park'].every(n => nagpur.some(c => c.name === n)));
    const cities = await (await fetch(`${base}/api/cities`)).json();
    check('GET /api/cities', ['Nagpur','Pune','Mumbai','Bengaluru'].every(c => cities.includes(c)));
    const nagpurGames = await (await fetch(`${base}/api/games?city=Nagpur`)).json();
    check('GET /api/games?city=Nagpur', nagpurGames.length >= 3 && nagpurGames.every(g => g.city === 'Nagpur'));
    const joined = await (await fetch(`${base}/api/games/2/join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'TestPlayer' }),
    })).json();
    check('POST /api/games/2/join', joined.players.includes('TestPlayer'));
    const booking = await (await fetch(`${base}/api/bookings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courtId: 1, date: '2026-12-20', slot: '17:00', name: 'TestPlayer' }),
    })).json();
    check('POST /api/bookings', booking.status === 'CONFIRMED');
  } catch (e) {
    console.error(e); failed++;
  }
  server.close();
  process.exit(failed ? 1 : 0);
});
