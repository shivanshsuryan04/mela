const router = require('express').Router();
const db = require('../db');
const { upload, uploadedUrl } = require('../upload');
const { validateEvent, eventValues, uniqueSlug, PRESETS, SECTION_TYPES } = require('../helpers');

const uploadFields = upload.fields([{ name: 'banner', maxCount: 1 }, { name: 'logo', maxCount: 1 }]);

router.get('/new', (req, res) => {
  res.render('event_form', { title: 'New event', mode: 'create', values: { mode: 'offline' }, errors: [] });
});

router.post('/', uploadFields, (req, res) => {
  const errors = validateEvent(req.body);
  if (errors.length) {
    return res.status(400).render('event_form', { title: 'New event', mode: 'create', values: req.body, errors });
  }

  const values = eventValues(req.body);

  const createEvent = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO events (org_id, slug, name, description, category, event_date, start_time, end_time,
        mode, venue, organizer_name, contact_email, contact_phone, banner, logo)
      VALUES (@org_id, @slug, @name, @description, @category, @event_date, @start_time, @end_time,
        @mode, @venue, @organizer_name, @contact_email, @contact_phone, @banner, @logo)
    `).run({
      ...values,
      org_id: req.session.orgId,
      slug: uniqueSlug(values.name),
      banner: uploadedUrl(req, 'banner'),
      logo: uploadedUrl(req, 'logo')
    });
    const eventId = info.lastInsertRowid;

    const addSection = db.prepare('INSERT INTO sections (event_id, type, title, body, position) VALUES (?, ?, ?, ?, ?)');
    addSection.run(eventId, 'about', SECTION_TYPES.about.title, values.description, 0);
    addSection.run(eventId, 'venue', SECTION_TYPES.venue.title, values.venue, 1);

    db.prepare('INSERT INTO form_fields (event_id, label, type, required, position) VALUES (?, ?, ?, ?, 0)')
      .run(eventId, PRESETS.phone.label, PRESETS.phone.type, 1);

    db.prepare('INSERT INTO tickets (event_id, name, quantity) VALUES (?, ?, ?)').run(eventId, 'General', 100);

    return eventId;
  });

  res.redirect(`/events/${createEvent()}/page`);
});

module.exports = router;
