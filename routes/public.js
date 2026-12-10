const router = require('express').Router();
const db = require('../db');
const { sendConfirmation } = require('../mailer');
const { today, isEmail, validateField, newRegCode, seatInfo, pageData } = require('../helpers');

function findPublicEvent(slug) {
  return db.prepare(`
    SELECT e.*, o.name AS org_name FROM events e
    JOIN organizations o ON o.id = e.org_id
    WHERE e.slug = ? AND e.status != 'draft'
  `).get(slug);
}

router.get('/', (req, res) => {
  const events = db.prepare(`
    SELECT e.*, o.name AS org_name FROM events e
    JOIN organizations o ON o.id = e.org_id
    WHERE e.status = 'published' AND e.event_date >= ?
    ORDER BY e.event_date ASC LIMIT 6
  `).all(today());
  res.render('home', { title: 'Event pages and free registrations', events });
});

router.get('/event/:slug', (req, res) => {
  const event = findPublicEvent(req.params.slug);
  if (!event) return res.status(404).render('error', { message: 'This event page is not available' });
  res.render('event_page', { title: event.name, event, preview: false, errors: [], values: {}, ...pageData(event) });
});

router.post('/event/:slug/register', (req, res) => {
  const event = findPublicEvent(req.params.slug);
  if (!event) return res.status(404).render('error', { message: 'This event page is not available' });

  const data = pageData(event);
  const errors = [];
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();

  if (!data.state.open) errors.push(data.state.message);
  if (!name) errors.push('Full name is required');
  if (!isEmail(email)) errors.push('Enter a valid email address');

  const ticket = data.seats.tickets.find(t => String(t.id) === req.body.ticket);
  if (!ticket) errors.push('Choose a ticket category');
  else if (ticket.available < 1) errors.push(`${ticket.name} tickets are sold out`);

  const answers = {};
  data.fields.forEach(field => {
    const value = req.body['f_' + field.id];
    const problem = validateField(field, value);
    if (problem) errors.push(problem);
    else if (value !== undefined && value !== '') answers[field.label] = [].concat(value).join(', ');
  });

  const showErrors = list => res.status(400).render('event_page', {
    title: event.name, event, preview: false, errors: list, values: req.body, ...data
  });

  if (errors.length) return showErrors(errors);

  const register = db.transaction(() => {
    if (db.prepare('SELECT 1 FROM registrations WHERE event_id = ? AND email = ?').get(event.id, email)) {
      return { error: 'This email is already registered for the event' };
    }
    const fresh = seatInfo(event).tickets.find(t => t.id === ticket.id);
    if (!fresh || fresh.available < 1) return { error: `${ticket.name} tickets just sold out` };

    const code = newRegCode();
    db.prepare('INSERT INTO registrations (reg_code, event_id, ticket_id, name, email, answers) VALUES (?, ?, ?, ?, ?, ?)')
      .run(code, event.id, ticket.id, name, email, JSON.stringify(answers));
    return { code };
  });

  const result = register();
  if (result.error) return showErrors([result.error]);

  sendConfirmation(event, { reg_code: result.code, name, email, ticket_name: ticket.name })
    .catch(err => console.error('Confirmation email failed:', err.message));

  res.redirect(`/event/${event.slug}/confirmation/${result.code}`);
});

router.get('/event/:slug/confirmation/:code', (req, res) => {
  const event = findPublicEvent(req.params.slug);
  const registration = event && db.prepare(`
    SELECT r.*, t.name AS ticket_name FROM registrations r
    JOIN tickets t ON t.id = r.ticket_id
    WHERE r.reg_code = ? AND r.event_id = ?
  `).get(req.params.code, event.id);

  if (!registration) return res.status(404).render('error', { message: 'We could not find that registration' });
  res.render('confirmation', { title: 'You are registered', event, registration, answers: JSON.parse(registration.answers) });
});

module.exports = router;
