// ── HAMBURGER MENU ──
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
hamburger.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

// ── SCROLL ANIMATIONS ──
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.12 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

// Immediately reveal elements already in view on load (fixes hero stats)
document.querySelectorAll('.fade-up').forEach(el => {
  const rect = el.getBoundingClientRect();
  if (rect.top < window.innerHeight) el.classList.add('visible');
});

// ── BOOKING FORM → WHATSAPP ──
const PHONE = '919246460009';

document.getElementById('bookingForm').addEventListener('submit', function (e) {
  e.preventDefault();
  const f = this;
  const data = {
    name: f.name.value.trim(),
    phone: f.phone.value.trim(),
    pickup: f.pickup.value.trim(),
    drop: f.drop.value.trim(),
    date: f.date.value,
    vehicle: f.vehicle.value,
    message: f.message.value.trim(),
    timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    ts: Date.now()
  };

  // Save to localStorage
  const bookings = JSON.parse(localStorage.getItem('ktt_bookings') || '[]');
  bookings.unshift(data);
  localStorage.setItem('ktt_bookings', JSON.stringify(bookings));

  // Build WhatsApp message
  const msg = `🚗 *New Booking Request – Kancharla Tours & Travels*\n\n` +
    `👤 *Name:* ${data.name}\n` +
    `📞 *Phone:* ${data.phone}\n` +
    `📍 *Pickup:* ${data.pickup}\n` +
    `🏁 *Drop:* ${data.drop}\n` +
    `📅 *Date:* ${data.date}\n` +
    `🚘 *Vehicle:* ${data.vehicle}\n` +
    `💬 *Message:* ${data.message || 'N/A'}\n\n` +
    `_Sent via website booking form_`;

  const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');

  // Show success
  document.getElementById('successMsg').style.display = 'block';
  f.reset();
  setTimeout(() => document.getElementById('successMsg').style.display = 'none', 5000);
});
