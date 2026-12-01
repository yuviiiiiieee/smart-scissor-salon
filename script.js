// SMART SCISSOR UNISEX STUDIO
// Supabase connection: paste your existing sb_publishable_ key below.
const SUPABASE_URL = 'https://xrkupxutkccybeqkjunt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'https://smartscissorsalon.netlify.app/';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Footer year
const yearElement = document.getElementById('year');
if (yearElement) yearElement.textContent = new Date().getFullYear();

// Mobile navigation
const menuButton = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
if (menuButton && navLinks) {
  menuButton.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  }));
}

// Appointment date validation
const dateInput = document.getElementById('customer-date');
const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
if (dateInput) dateInput.min = localToday;

// Appointment booking - saves to the existing Supabase appointments table
const bookingForm = document.getElementById('booking-form');
if (bookingForm) {
  bookingForm.addEventListener('submit', async event => {
    event.preventDefault();
    const name = document.getElementById('customer-name').value.trim();
    const phone = document.getElementById('customer-phone').value.trim();
    const service = document.getElementById('customer-service').value;
    const date = document.getElementById('customer-date').value;
    const time = document.getElementById('customer-time').value;
    const notes = document.getElementById('customer-note')?.value.trim() || '';
    const message = document.getElementById('form-message');
    const submitButton = bookingForm.querySelector('[type="submit"]');
    if (!name || !phone || !service || !date || !time) {
      message.textContent = 'Please fill in all required fields.';
      return;
    }
    if (!/^[0-9]{10,15}$/.test(phone)) {
      message.textContent = 'Please enter a valid mobile number.';
      return;
    }
    if (date < localToday) {
      message.textContent = 'Please select today or a future date.';
      return;
    }
    message.textContent = 'Please wait, saving your appointment...';
    if (submitButton) submitButton.disabled = true;
    try {
      const { error } = await supabaseClient.from('appointments').insert([{
        customer_name: name,
        phone,
        service,
        appointment_date: date,
        appointment_time: time,
        notes,
        status: 'pending'
      }]);
      if (error) throw error;
      message.textContent = `Thank you, ${name}! Your appointment request has been submitted successfully.`;
      bookingForm.reset();
      if (dateInput) dateInput.min = localToday;
    } catch (error) {
      console.error('Booking error:', error);
      message.textContent = 'Booking could not be saved: ' + error.message;
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// Spin & Win - unlimited spins; mobile number is required for EVERY spin.
(() => {
  const canvas = document.getElementById('prize-wheel');
  const button = document.getElementById('spin-button');
  const result = document.getElementById('spin-result');
  const phoneInput = document.getElementById('spin-phone');
  if (!canvas || !button || !result || !phoneInput) return;

  const ctx = canvas.getContext('2d');
  const prizes = ['Surprise Gift', 'Free D-Tan', 'Global Hair Colour 10% OFF', 'Free Head Massage', 'Free Hair Wash', '10% OFF Next Service', '₹50 OFF Next Services', 'Better Luck Next Time', 'Hair Spa 10% OFF'];
  const colors = ['#e9c15a', '#17130c', '#e9c15a', '#17130c', '#e9c15a', '#17130c', '#e9c15a', '#17130c', '#e9c15a'];
  const size = canvas.width;
  const center = size / 2;
  const radius = size / 2 - 8;
  const slice = (Math.PI * 2) / prizes.length;
  let rotation = 0;
  let spinning = false;
  let pendingSave = null;

  function drawWheel(angle = rotation) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);
    prizes.forEach((prize, i) => {
      const start = -Math.PI / 2 + i * slice;
      const end = start + slice;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();
      ctx.strokeStyle = '#fff1d9';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.save();
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = (i % 2 === 0) ? '#17130c' : '#f8df91';
      ctx.font = 'bold 11px Arial';
      const labelLines = {
        'Surprise Gift': ['Surprise', 'Gift'],
        'Free D-Tan': ['Free', 'D-Tan'],
        'Global Hair Colour 10% OFF': ['Global Hair', 'Colour 10% OFF'],
        'Free Head Massage': ['Free Head', 'Massage'],
        'Free Hair Wash': ['Free Hair', 'Wash'],
        '10% OFF Next Service': ['10% OFF', 'Next Service'],
        '₹50 OFF Next Services': ['₹50 OFF', 'Next Services'],
        'Better Luck Next Time': ['Better Luck', 'Next Time'],
        'Hair Spa 10% OFF': ['Hair Spa', '10% OFF']
      };
      const lines = labelLines[prize] || [prize];
      ctx.fillText(lines[0], radius - 12, -7, radius * .62);
      if (lines[1]) ctx.fillText(lines[1], radius - 12, 9, radius * .62);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#c8a46b';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();
  }

  async function saveSpinResult() {
    if (!pendingSave) return;
    button.disabled = true;
    button.textContent = 'SAVING RESULT...';
    result.textContent = `Congratulations! You won ${pendingSave.prize}! Saving your result...`;
    try {
      const { error } = await supabaseClient.from('spin_wins').insert([{
        customer_phone: pendingSave.phone,
        prize: pendingSave.prize
      }]);
      if (error) throw error;
      result.textContent = `🎉 Congratulations! You won ${pendingSave.prize}! Your result has been saved.`;
      pendingSave = null;
      phoneInput.value = '';
      phoneInput.disabled = false;
      button.disabled = false;
      button.textContent = 'SPIN AGAIN ↻';
      phoneInput.focus();
    } catch (error) {
      console.error('Spin saving error:', error);
      result.textContent = `You won ${pendingSave.prize}, but saving failed. Press RETRY SAVE to save this result.`;
      phoneInput.disabled = false;
      button.disabled = false;
      button.textContent = 'RETRY SAVE';
    }
  }

  drawWheel();
  button.addEventListener('click', () => {
    // If the previous result could not be saved, retry it before starting another spin.
    if (pendingSave && !spinning) {
      saveSpinResult();
      return;
    }
    if (spinning || button.disabled) return;
    const phone = phoneInput.value.trim();
    if (!/^[0-9]{10}$/.test(phone)) {
      result.textContent = 'Please enter a valid 10-digit mobile number before every spin.';
      phoneInput.focus();
      return;
    }
    spinning = true;
    button.disabled = true;
    phoneInput.disabled = true;
    button.textContent = 'SPINNING...';
    result.textContent = 'Good luck! Your wheel is spinning…';
    const winningIndex = Math.floor(Math.random() * prizes.length);
    const desired = (Math.PI * 2) - (winningIndex + 0.5) * slice;
    const current = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const extra = 6 * Math.PI * 2 + ((desired - current + Math.PI * 2) % (Math.PI * 2));
    const startRotation = rotation;
    const endRotation = rotation + extra;
    const duration = 4300;
    const startTime = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      rotation = startRotation + (endRotation - startRotation) * eased;
      drawWheel(rotation);
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        rotation = endRotation % (Math.PI * 2);
        drawWheel(rotation);
        spinning = false;
        pendingSave = { phone, prize: prizes[winningIndex] };
        saveSpinResult();
      }
    }
    requestAnimationFrame(animate);
  });
})();
