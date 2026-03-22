const WA = '919246460009';

const ROUTES = [
  { id:'hyd-vjw', from:'Hyderabad', to:'Vijayawada', dur:'5h 30m', dist:'275 km', fare:450,  dep:'06:00 AM', arr:'11:30 AM' },
  { id:'hyd-blr', from:'Hyderabad', to:'Bangalore',  dur:'9h 00m', dist:'570 km', fare:750,  dep:'08:00 PM', arr:'05:00 AM' },
  { id:'hyd-tpt', from:'Hyderabad', to:'Tirupati',   dur:'7h 00m', dist:'420 km', fare:600,  dep:'09:00 PM', arr:'04:00 AM' },
  { id:'hyd-che', from:'Hyderabad', to:'Chennai',    dur:'8h 30m', dist:'630 km', fare:700,  dep:'07:00 PM', arr:'03:30 AM' },
  { id:'hyd-mum', from:'Hyderabad', to:'Mumbai',     dur:'13h 00m',dist:'710 km', fare:950,  dep:'05:00 PM', arr:'06:00 AM' },
  { id:'hyd-pune',from:'Hyderabad', to:'Pune',       dur:'11h 00m',dist:'560 km', fare:850,  dep:'06:00 PM', arr:'05:00 AM' },
];

const VEHICLES = [
  {
    id:'tempo', name:'Tempo Traveller', icon:'🚌', fare:1,
    img:'assets/tempo_trveller.jpeg',
    type:'AC Sleeper / Seater', amenities:'AC · USB Charging · Water Bottle',
    // Layout: rows of [left-seats, right-seats], null = no seat (aisle gap)
    // Each row: [seatId or null, seatId or null | aisle | seatId or null, seatId or null]
    rows:[
      ['S1','S2',null,'S3','S4'],
      ['S5','S6',null,'S7','S8'],
      ['S9','S10',null,'S11','S12'],
      ['S13','S14',null,'S15','S16'],
    ],
    backRow:['S17','S18','S19','S20','S21'],
    total:21,
    // Pre-simulate some booked seats per route (will be overridden by localStorage)
    defaultBooked:{ 'hyd-vjw':['S3','S7','S12'], 'hyd-blr':['S1','S5','S9','S14'], 'hyd-tpt':['S2','S8'], 'hyd-che':['S4','S10','S16'], 'hyd-mum':['S6','S11'], 'hyd-pune':['S3','S15','S19'] }
  },
  {
    id:'innova', name:'Toyota Innova', icon:'🚐', fare:1.1,
    img:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&q=80',
    type:'AC Seater', amenities:'AC · Music · Comfortable Seats',
    rows:[
      ['S1','S2',null,'S3'],
      ['S4','S5',null,'S6'],
    ],
    backRow:['S7'],
    total:7,
    defaultBooked:{ 'hyd-vjw':['S2'], 'hyd-blr':['S1','S4'], 'hyd-tpt':['S3'], 'hyd-che':['S5'], 'hyd-mum':['S2','S6'], 'hyd-pune':['S1'] }
  },
  {
    id:'ertiga', name:'Maruti Ertiga', icon:'🚙', fare:0.95,
    img:'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=600&q=80',
    type:'AC Seater', amenities:'AC · Music · Spacious',
    rows:[
      ['S1','S2',null,'S3'],
      ['S4','S5',null,'S6'],
    ],
    backRow:[],
    total:6,
    defaultBooked:{ 'hyd-vjw':['S1'], 'hyd-blr':['S3'], 'hyd-tpt':['S2'], 'hyd-che':['S4'], 'hyd-mum':['S5'], 'hyd-pune':['S6'] }
  },
  {
    id:'dzire', name:'Swift Dzire', icon:'🚗', fare:0.9,
    img:'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=600&q=80',
    type:'AC Seater', amenities:'AC · Music · Comfortable',
    rows:[
      ['S1','S2',null,'S3'],
      ['S4',null,null,null],
    ],
    backRow:[],
    total:4,
    defaultBooked:{ 'hyd-vjw':['S2'], 'hyd-blr':['S1'], 'hyd-tpt':[], 'hyd-che':['S3'], 'hyd-mum':['S4'], 'hyd-pune':['S2'] }
  },
];

// STATE
let S = { step:1, route:null, date:'', vehicle:null, selected:[], bookedMap:{} };

// INIT
document.addEventListener('DOMContentLoaded', () => {
  S.bookedMap = JSON.parse(localStorage.getItem('ktt_seats') || '{}');
  fillDropdowns();
  setMinDate();
  initScrollAnim();
  showStep(1);
});

function fillDropdowns() {
  const froms = [...new Set(ROUTES.map(r => r.from))];
  const tos   = [...new Set(ROUTES.map(r => r.to))];
  const fEl = document.getElementById('fromCity');
  const tEl = document.getElementById('toCity');
  froms.forEach(c => fEl.innerHTML += `<option>${c}</option>`);
  tos.forEach(c   => tEl.innerHTML += `<option>${c}</option>`);
}

function setMinDate() {
  const today = new Date().toISOString().split('T')[0];
  const el = document.getElementById('travelDate');
  el.min = today;
  el.value = today;
}

// STEP CONTROL
function showStep(n) {
  S.step = n;
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('show', +p.dataset.step === n));
  // step bar
  document.querySelectorAll('.sb-step').forEach(s => {
    const sn = +s.dataset.step;
    s.classList.toggle('active', sn === n);
    s.classList.toggle('done', sn < n);
  });
  document.querySelectorAll('.sb-line').forEach(l => l.classList.toggle('done', +l.dataset.after < n));
  window.scrollTo({ top: document.getElementById('app').offsetTop - 70, behavior:'smooth' });
}

// STEP 1 – SEARCH
function searchRoute() {
  const from = document.getElementById('fromCity').value;
  const to   = document.getElementById('toCity').value;
  const date = document.getElementById('travelDate').value;
  if (!from || !to || !date) { alert2('Please fill all fields.'); return; }
  if (from === to) { alert2('Pickup and destination cannot be the same.'); return; }
  const route = ROUTES.find(r => r.from === from && r.to === to);
  if (!route) { alert2(`No route found: ${from} → ${to}`); return; }
  S.route = route; S.date = date; S.selected = [];
  buildSeatStep();
  showStep(2);
}

function quickRoute(from, to) {
  document.getElementById('fromCity').value = from;
  document.getElementById('toCity').value = to;
  document.getElementById('app').scrollIntoView({ behavior:'smooth' });
}

// STEP 2 – SEAT SELECTION
function buildSeatStep() {
  // Route pill
  document.getElementById('routePill').innerHTML =
    `<span class="rp-from">📍 ${S.route.from}</span>
     <span class="rp-arr">→</span>
     <span class="rp-to">🏁 ${S.route.to}</span>
     <span class="rp-meta">• ${S.route.dur} • ${S.route.dist} • Dep: ${S.route.dep}</span>
     <span class="rp-date">📅 ${fmtDate(S.date)}</span>`;

  // Vehicle tabs
  const tabsEl = document.getElementById('vtabs');
  tabsEl.innerHTML = VEHICLES.map((v, i) => {
    const booked = getBooked(v);
    const avail  = v.total - booked.length;
    const badge  = avail > 0
      ? `<span class="avail-badge">${avail} left</span>`
      : `<span class="full-badge">Full</span>`;
    return `<div class="vtab${i===0?' active':''}" onclick="pickVehicle('${v.id}',this)">${v.icon} ${v.name} ${badge}</div>`;
  }).join('');

  pickVehicle(VEHICLES[0].id, tabsEl.firstElementChild);
}

function pickVehicle(vid, tabEl) {
  document.querySelectorAll('.vtab').forEach(t => t.classList.remove('active'));
  tabEl.classList.add('active');
  S.vehicle = VEHICLES.find(v => v.id === vid);
  S.selected = [];
  renderBusPreview();
  renderSeatMap();
}

// Parse "HH:MM AM/PM" on a given date string (yyyy-mm-dd), handles overnight (arr < dep = next day)
function tripArrivalMs(route, dateStr) {
  function parseTime(t, baseDate) {
    const [time, meridiem] = t.split(' ');
    let [h, m] = time.split(':').map(Number);
    if (meridiem === 'PM' && h !== 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    const d = new Date(baseDate + 'T00:00:00');
    d.setHours(h, m, 0, 0);
    return d.getTime();
  }
  const depMs = parseTime(route.dep, dateStr);
  let   arrMs = parseTime(route.arr, dateStr);
  if (arrMs <= depMs) arrMs += 86400000; // overnight: arrival is next day
  return arrMs;
}

function getBooked(vehicle) {
  const key = `${S.route.id}_${vehicle.id}_${S.date}`;
  // If bus has arrived (within 1hr before arrival), clear seats so next booking cycle opens
  const arrMs = tripArrivalMs(S.route, S.date);
  if (Date.now() >= arrMs - 3600000) {
    // Auto-clear this trip's seats from localStorage
    if (S.bookedMap[key]) {
      delete S.bookedMap[key];
      localStorage.setItem('ktt_seats', JSON.stringify(S.bookedMap));
    }
    return []; // all seats open
  }
  const fromStorage = S.bookedMap[key] || [];
  const defaults    = vehicle.defaultBooked[S.route.id] || [];
  return [...new Set([...fromStorage, ...defaults])];
}

function renderBusPreview() {
  const v = S.vehicle;
  const booked = getBooked(v);
  document.getElementById('bpcImg').src = v.img;
  document.getElementById('bpcName').textContent = v.name;
  document.getElementById('bpcType').textContent = v.type;
  document.getElementById('bpcAmenities').textContent = v.amenities;
  document.getElementById('bpcRoute').textContent = `${S.route.from} → ${S.route.to}`;
  document.getElementById('bpcDep').textContent = S.route.dep;
  document.getElementById('bpcArr').textContent = S.route.arr;
  document.getElementById('bpcAvail').textContent = `${v.total - booked.length} / ${v.total}`;
  document.getElementById('bpcFare').textContent = `₹${S.route.fare}`;
}

function renderSeatMap() {
  const v      = S.vehicle;
  const booked = getBooked(v);
  let html = '';

  // Bus nose
  html += `<div class="bus-nose">
    <span class="bus-nose-label">🚌 ${v.name} &nbsp;|&nbsp; Front (Driver's Side)</span>
    <div class="driver-box">🧑‍✈️</div>
  </div>
  <div class="bus-chassis">`;

  // Main rows
  v.rows.forEach((row, ri) => {
    html += `<div class="seat-row"><div class="row-num">${ri+1}</div>`;
    row.forEach((sid, ci) => {
      if (sid === null) {
        html += `<div class="aisle"></div>`;
      } else {
        const isBooked   = booked.includes(sid);
        const isSelected = S.selected.includes(sid);
        const cls = isBooked ? 'booked' : isSelected ? 'selected' : 'avail';
        const tip = isBooked ? `${sid} – Booked` : `${sid} – ₹${S.route.fare} – Click to select`;
        html += `<div class="seat ${cls}" data-sid="${sid}" title="${tip}" onclick="toggleSeat(this)">
          <span class="seat-ico">💺</span>
          <span class="seat-lbl">${sid}</span>
        </div>`;
      }
    });
    html += `</div>`;
  });

  // Back row
  if (v.backRow && v.backRow.length) {
    html += `<div class="back-row">`;
    v.backRow.forEach(sid => {
      const isBooked   = booked.includes(sid);
      const isSelected = S.selected.includes(sid);
      const cls = isBooked ? 'booked' : isSelected ? 'selected' : 'avail';
      const tip = isBooked ? `${sid} – Booked` : `${sid} – ₹${S.route.fare} – Click to select`;
      html += `<div class="seat ${cls}" data-sid="${sid}" title="${tip}" onclick="toggleSeat(this)">
        <span class="seat-ico">💺</span>
        <span class="seat-lbl">${sid}</span>
      </div>`;
    });
    html += `</div>`;
  }

  html += `</div>`; // close chassis
  document.getElementById('seatMap').innerHTML = html;
  refreshSelBar();
}

function toggleSeat(el) {
  if (el.classList.contains('booked')) return;
  const sid = el.dataset.sid;
  if (S.selected.includes(sid)) {
    S.selected = S.selected.filter(s => s !== sid);
    el.classList.remove('selected');
    el.classList.add('avail');
    el.title = `${sid} – ₹${S.route.fare} – Click to select`;
  } else {
    S.selected.push(sid);
    el.classList.remove('avail');
    el.classList.add('selected');
    el.title = `${sid} – Selected`;
  }
  refreshSelBar();
}

function refreshSelBar() {
  const total = S.selected.length * S.route.fare;
  const chips = S.selected.map(s => `<span class="chip">${s}</span>`).join('') ||
    `<span style="color:var(--muted);font-size:.75rem;">No seat selected</span>`;
  document.getElementById('selBar').innerHTML =
    `<span class="sel-bar-lbl">Selected:</span>
     <div class="sel-chips">${chips}</div>
     ${S.selected.length ? `<span class="fare-display">₹${total}</span>` : ''}
     <button class="btn-proceed" onclick="goToForm()" ${S.selected.length===0?'disabled':''}>
       Continue →
     </button>`;
}

function goToForm() {
  if (!S.selected.length) { alert2('Please select at least one seat.'); return; }
  buildForm();
  showStep(3);
}

// STEP 3 – BOOKING FORM
function buildForm() {
  const fare = S.selected.length * S.route.fare;
  document.getElementById('fRoute').value   = `${S.route.from} → ${S.route.to}`;
  document.getElementById('fDate').value    = fmtDate(S.date);
  document.getElementById('fVehicle').value = S.vehicle.name;
  document.getElementById('fSeats').value   = S.selected.join(', ');

  document.getElementById('summaryCard').innerHTML =
    `<h4>📋 Booking Summary</h4>
     <div class="sum-row"><span>Route</span><strong>${S.route.from} → ${S.route.to}</strong></div>
     <div class="sum-row"><span>Date</span><strong>${fmtDate(S.date)}</strong></div>
     <div class="sum-row"><span>Departure</span><strong>${S.route.dep}</strong></div>
     <div class="sum-row"><span>Vehicle</span><strong>${S.vehicle.icon} ${S.vehicle.name}</strong></div>
     <div class="sum-row"><span>Seat(s)</span><strong>${S.selected.join(', ')}</strong></div>
     <div class="sum-divider"></div>
     <div class="sum-fare-row">
       <span>₹${S.route.fare} × ${S.selected.length} seat(s)</span>
       <strong>₹${fare}</strong>
     </div>`;
}

// SUBMIT
document.getElementById('bookForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const name  = document.getElementById('fName').value.trim();
  const phone = document.getElementById('fPhone').value.trim();
  if (!name || !phone) { alert2('Please enter your name and phone number.'); return; }

  // Save booked seats to localStorage
  const key = `${S.route.id}_${S.vehicle.id}_${S.date}`;
  S.bookedMap[key] = [...new Set([...(S.bookedMap[key]||[]), ...S.selected])];
  localStorage.setItem('ktt_seats', JSON.stringify(S.bookedMap));

  const fare = S.selected.length * S.route.fare;
  const booking = {
    name, phone,
    route: `${S.route.from} → ${S.route.to}`,
    vehicle: S.vehicle.name,
    seats: S.selected.join(', '),
    date: fmtDate(S.date),
    fare: `₹${fare}`,
    note: document.getElementById('fNote').value.trim(),
    timestamp: new Date().toLocaleString('en-IN', { timeZone:'Asia/Kolkata' }),
    ts: Date.now()
  };

  // Save to bookings list (for admin panel)
  const all = JSON.parse(localStorage.getItem('ktt_bookings') || '[]');
  all.unshift(booking);
  localStorage.setItem('ktt_bookings', JSON.stringify(all));

  // WhatsApp
  const msg =
    `🚌 *New Booking – Kancharla Tours & Travels*\n\n` +
    `👤 *Name:* ${name}\n` +
    `📞 *Phone:* ${phone}\n` +
    `🛣️ *Route:* ${booking.route}\n` +
    `🚘 *Vehicle:* ${booking.vehicle}\n` +
    `💺 *Seat(s):* ${booking.seats}\n` +
    `📅 *Date:* ${booking.date}\n` +
    `🕐 *Departure:* ${S.route.dep}\n` +
    `💰 *Total Fare:* ${booking.fare}\n` +
    `📝 *Note:* ${booking.note || 'None'}\n\n` +
    `_Sent via KTT Seat Booking_`;

  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank');
  showSuccess(booking);
});

function showSuccess(b) {
  document.getElementById('bookFormPanel').style.display = 'none';
  const sc = document.getElementById('successPanel');
  sc.style.display = 'block';
  sc.innerHTML =
    `<div class="success-wrap">
      <span class="s-icon">🎉</span>
      <h2>Booking Request Sent!</h2>
      <p>Your booking has been sent via WhatsApp.<br>We'll confirm your seat shortly.</p>
      <div class="success-box">
        <div>👤 ${b.name}</div>
        <div>🛣️ ${b.route}</div>
        <div>💺 Seat(s): ${b.seats}</div>
        <div>📅 ${b.date}</div>
        <div>💰 ${b.fare}</div>
      </div><br>
      <button class="btn-again" onclick="resetAll()">🔄 Book Another Trip</button>
    </div>`;
  window.scrollTo({ top: document.getElementById('app').offsetTop - 70, behavior:'smooth' });
}

function resetAll() {
  S.route = null; S.vehicle = null; S.selected = [];
  document.getElementById('bookFormPanel').style.display = '';
  document.getElementById('successPanel').style.display = 'none';
  document.getElementById('bookForm').reset();
  showStep(1);
}

// UTILS
function fmtDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
}

function alert2(msg) {
  const el = document.getElementById('alertBox');
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => el.style.display = 'none', 3500);
}

function initScrollAnim() {
  const obs = new IntersectionObserver(entries =>
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('vis'); }), { threshold:.1 });
  document.querySelectorAll('.fu').forEach(el => obs.observe(el));
}
