const crypto = require('crypto');
const db = require('./db');

const CATEGORIES = ['Conference', 'Workshop', 'Hackathon', 'Cultural', 'Sports', 'Meetup', 'Webinar', 'Other'];

const FONTS = {
  serif: "Rockwell, 'Roboto Slab', 'Bookman Old Style', Georgia, serif",
  sans: "'Segoe UI', Tahoma, Verdana, Arial, sans-serif",
  mono: "'Courier New', Courier, monospace"
};

const SECTION_TYPES = {
  about: { title: 'About the Event', hint: 'Plain text. Every new line becomes a paragraph.' },
  schedule: { title: 'Event Schedule', hint: 'One item per line, like: 10:00 AM | Opening talk' },
  speakers: { title: 'Speakers and Guests', hint: 'One person per line, like: Riya Sharma | Engineer at Zoho' },
  sponsors: { title: 'Sponsors', hint: 'One per line, like: Acme Labs | Gold (the part after | is optional)' },
  venue: { title: 'Venue Details', hint: 'Address, directions, parking or the meeting link' },
  faqs: { title: 'FAQs', hint: 'One per line, like: Is food provided? | Yes, lunch is included' },
  contact: { title: 'Contact Information', hint: 'Who to reach and how' }
};

const FIELD_TYPES = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  dropdown: 'Dropdown',
  radio: 'Radio buttons',
  checkbox: 'Checkboxes',
  date: 'Date'
};

const PRESETS = {
  phone: { label: 'Phone number', type: 'phone', required: 1 },
  college: { label: 'College / University', type: 'text' },
  course: { label: 'Course / Branch', type: 'text' },
  year: { label: 'Year of study', type: 'dropdown', options: ['1st year', '2nd year', '3rd year', '4th year', 'Other'] },
  company: { label: 'Company', type: 'text' },
  designation: { label: 'Designation', type: 'text' },
  age: { label: 'Age', type: 'number' },
  gender: { label: 'Gender', type: 'radio', options: ['Female', 'Male', 'Other'] },
  address: { label: 'Address', type: 'textarea' }
};

const OPTION_TYPES = ['dropdown', 'radio', 'checkbox'];

const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isPhone = v => /^\+?[0-9\s-]{10,15}$/.test(v);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
const isTime = v => /^\d{2}:\d{2}$/.test(v || '');

function today() {
  return new Date().toLocaleDateString('en-CA');
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTime(t) {
  if (!t) return '';
  const [hh, mm] = t.split(':').map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
}

function lines(text) {
  return (text || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => l.split('|').map(part => part.trim()));
}

function optionsOf(field) {
  return field.options ? JSON.parse(field.options) : [];
}

function parseOptions(text) {
  return (text || '').split(',').map(o => o.trim()).filter(Boolean);
}

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function uniqueSlug(name) {
  const base = slugify(name) || 'event';
  let slug = base;
  let n = 2;
  while (db.prepare('SELECT 1 FROM events WHERE slug = ?').get(slug)) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

function newRegCode() {
  let code;
  do {
    code = 'MELA-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  } while (db.prepare('SELECT 1 FROM registrations WHERE reg_code = ?').get(code));
  return code;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function moveRow(table, id, eventId, direction) {
  const rows = db.prepare(`SELECT id FROM ${table} WHERE event_id = ? ORDER BY position, id`).all(eventId);
  const i = rows.findIndex(r => r.id === id);
  const j = direction === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  const update = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`);
  rows.forEach((row, index) => update.run(index, row.id));
}

function nextPosition(table, eventId) {
  return db.prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS n FROM ${table} WHERE event_id = ?`).get(eventId).n;
}

function validateEvent(b) {
  const errors = [];
  if (!b.name || !b.name.trim()) errors.push('Event name is required');
  if (!b.description || !b.description.trim()) errors.push('Description is required');
  if (!CATEGORIES.includes(b.category)) errors.push('Choose a category');
  if (!isDate(b.event_date)) errors.push('Choose a valid event date');
  if (!isTime(b.start_time) || !isTime(b.end_time)) errors.push('Start time and end time are required');
  else if (b.end_time <= b.start_time) errors.push('End time must be after the start time');
  if (!['online', 'offline'].includes(b.mode)) errors.push('Choose online or offline');
  if (!b.venue || !b.venue.trim()) errors.push('Venue or meeting link is required');
  if (!b.organizer_name || !b.organizer_name.trim()) errors.push('Organizer name is required');
  if (!isEmail((b.contact_email || '').trim())) errors.push('Enter a valid contact email');
  if (b.contact_phone && b.contact_phone.trim() && !isPhone(b.contact_phone.trim())) errors.push('Enter a valid contact phone');
  return errors;
}

function eventValues(b) {
  const clean = key => (b[key] || '').trim();
  return {
    name: clean('name'),
    description: clean('description'),
    category: b.category,
    event_date: b.event_date,
    start_time: b.start_time,
    end_time: b.end_time,
    mode: b.mode,
    venue: clean('venue'),
    organizer_name: clean('organizer_name'),
    contact_email: clean('contact_email'),
    contact_phone: clean('contact_phone') || null
  };
}

function validateField(field, value) {
  const empty = value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
  if (empty) return field.required ? `${field.label} is required` : null;

  const text = String(value).trim();
  const options = optionsOf(field);

  if (field.type === 'email' && !isEmail(text)) return `${field.label} must be a valid email`;
  if (field.type === 'phone' && !isPhone(text)) return `${field.label} must be a valid phone number`;
  if (field.type === 'number' && isNaN(Number(text))) return `${field.label} must be a number`;
  if (field.type === 'date' && !isDate(text)) return `${field.label} must be a valid date`;
  if ((field.type === 'dropdown' || field.type === 'radio') && !options.includes(text)) return `Pick a valid option for ${field.label}`;
  if (field.type === 'checkbox' && ![].concat(value).every(v => options.includes(v))) return `Pick valid options for ${field.label}`;
  return null;
}

function seatInfo(event) {
  const tickets = db.prepare(`
    SELECT t.*, (SELECT COUNT(*) FROM registrations r WHERE r.ticket_id = t.id) AS sold
    FROM tickets t WHERE t.event_id = ? ORDER BY t.id
  `).all(event.id);
  const total = db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE event_id = ?').get(event.id).n;
  const eventLeft = event.max_registrations ? Math.max(0, event.max_registrations - total) : Infinity;

  tickets.forEach(t => {
    t.available = Math.max(0, Math.min(t.quantity - t.sold, eventLeft));
  });

  const ticketsLeft = tickets.reduce((sum, t) => sum + Math.max(0, t.quantity - t.sold), 0);
  return { tickets, total, left: Math.min(ticketsLeft, eventLeft) };
}

function registrationState(event, seats) {
  const now = today();
  if (event.status === 'cancelled') return { open: false, message: 'This event has been cancelled.' };
  if (event.status === 'closed') return { open: false, message: 'Registrations for this event are closed.' };
  if (seats.tickets.length === 0) return { open: false, message: 'Tickets are not available yet.' };
  if (event.reg_start && now < event.reg_start) return { open: false, message: `Registrations open on ${formatDate(event.reg_start)}.` };
  if (event.reg_end && now > event.reg_end) return { open: false, message: 'The registration period has ended.' };
  if (seats.left < 1) return { open: false, message: 'Sold out. All seats are taken.' };
  return { open: true, message: '' };
}

function pageData(event) {
  const sections = db.prepare('SELECT * FROM sections WHERE event_id = ? ORDER BY position, id').all(event.id);
  const fields = db.prepare('SELECT * FROM form_fields WHERE event_id = ? ORDER BY position, id').all(event.id);
  const seats = seatInfo(event);
  return { sections, fields, seats, state: registrationState(event, seats) };
}

module.exports = {
  CATEGORIES, FONTS, SECTION_TYPES, FIELD_TYPES, PRESETS, OPTION_TYPES,
  isEmail, isPhone, isDate, today, formatDate, formatTime, lines, optionsOf, parseOptions,
  uniqueSlug, newRegCode, csvCell, moveRow, nextPosition,
  validateEvent, eventValues, validateField, seatInfo, registrationState, pageData
};
