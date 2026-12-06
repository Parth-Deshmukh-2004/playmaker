'use strict';
const $ = (s) => document.querySelector(s);
const nameInput = $('#myName');
nameInput.value = localStorage.getItem('playmate-name') || '';
nameInput.addEventListener('change', () => { localStorage.setItem('playmate-name', nameInput.value.trim()); loadMyBookings(); });

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3000); }
function myName() { const n = nameInput.value.trim(); if (!n) toast('Enter your name at the top first'); return n; }
const icon = { football: '⚽', cricket: '🏏', badminton: '🏸' };

let currentSport = '', currentCity = '';
async function loadGames(sport = currentSport, city = currentCity) {
  currentSport = sport; currentCity = city;
  const q = new URLSearchParams(); if (sport) q.set('sport', sport); if (city) q.set('city', city);
  const games = await (await fetch('/api/games' + (q.toString() ? `?${q}` : ''))).json();
  $('#gameGrid').innerHTML = games.map((g) => `
    <div class="card">
      <span class="tag ${g.status === 'FULL' ? 'full' : ''}">${icon[g.sport]} ${g.sport} · ${g.status}</span>
      <h3>${g.title}</h3>
      <p class="muted">${g.court} · ${g.area} · ${g.city}<br>${g.date} at ${g.time} · Host: ${g.host} · ${g.level}</p>
      <div class="bar"><i style="width:${Math.round(g.players.length / g.maxPlayers * 100)}%"></i></div>
      <p>${g.players.length}/${g.maxPlayers} players · ${g.slotsLeft} slots left · ₹${g.pricePerPlayer}/player</p>
      <p class="muted">${g.players.join(', ')}</p>
      <button class="btn" ${g.status === 'FULL' ? 'disabled' : ''} onclick="joinGame(${g.id})">${g.status === 'FULL' ? 'Game Full' : 'Join Game'}</button>
    </div>`).join('') || '<p class="muted">No games yet — create one!</p>';
}

async function joinGame(id) {
  const name = myName(); if (!name) return;
  const r = await fetch(`/api/games/${id}/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
  const data = await r.json();
  toast(r.ok ? `Joined! ${data.slotsLeft} slots left.` : data.error);
  loadGames();
}

async function loadCourts(city = currentCity) {
  const courts = await (await fetch('/api/courts' + (city ? `?city=${encodeURIComponent(city)}` : ''))).json();
  $('#courtGrid').innerHTML = courts.map((c) => `
    <div class="card">
      <span class="tag">${icon[c.sport]} ${c.sport}</span>
      <h3>${c.name}</h3>
      <p class="muted">${c.area} · ${c.city} · ${c.surface}<br>₹${c.pricePerHour}/hour (sample price)</p>
      <p>Book a slot today:</p>
      ${c.slots.map((s) => `<button class="slot" onclick="bookCourt(${c.id},'${s}')">${s}</button>`).join('')}
    </div>`).join('');
  $('#courtSelect').innerHTML = courts.map((c) => `<option value="${c.id}">${c.name} (${c.sport})</option>`).join('');
}

async function bookCourt(courtId, slot) {
  const name = myName(); if (!name) return;
  const date = new Date().toISOString().slice(0, 10);
  const r = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courtId, date, slot, name }) });
  const data = await r.json();
  toast(r.ok ? `Booked ${data.court} at ${slot} — ₹${data.amount}` : data.error);
  loadMyBookings();
}

async function loadMyBookings() {
  const name = nameInput.value.trim(); if (!name) return;
  const list = await (await fetch(`/api/bookings?name=${encodeURIComponent(name)}`)).json();
  $('#myBookings').innerHTML = list.length ? list.map((b) => `
    <div class="card"><span class="tag">${b.status}</span><h3>${b.court}</h3>
    <p class="muted">${b.area} · ${b.city || ''}<br>${b.date} at ${b.slot} · ₹${b.amount}</p></div>`).join('')
    : '<p class="muted">No bookings yet for ' + name + '.</p>';
}

document.querySelectorAll('.chip').forEach((chip) => chip.addEventListener('click', () => {
  document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active'); loadGames(chip.dataset.sport, currentCity);
}));

async function loadCities() {
  const cities = await (await fetch('/api/cities')).json();
  $('#cityFilters').innerHTML = [''].concat(cities).map((c) =>
    `<button data-city="${c}" class="chip city-chip ${c === '' ? 'active' : ''}">${c || 'All Cities'}</button>`).join('');
  document.querySelectorAll('.city-chip').forEach((chip) => chip.addEventListener('click', () => {
    document.querySelectorAll('.city-chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active'); loadGames(currentSport, chip.dataset.city); loadCourts(chip.dataset.city);
  }));
}

$('#createForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const host = myName(); if (!host) return;
  const body = Object.fromEntries(new FormData(e.target).entries());
  body.host = host;
  const r = await fetch('/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  toast(r.ok ? 'Game created — players can join now!' : (await r.json()).error);
  loadGames();
});

loadCities(); loadGames(); loadCourts(); loadMyBookings();
