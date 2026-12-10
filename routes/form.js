const router = require('express').Router();
const db = require('../db');
const { FIELD_TYPES, PRESETS, OPTION_TYPES, parseOptions, moveRow, nextPosition } = require('../helpers');

function findField(req, res, next) {
  const field = db.prepare('SELECT * FROM form_fields WHERE id = ? AND event_id = ?').get(req.params.fid, req.event.id);
  if (!field) return res.status(404).render('error', { message: 'Field not found' });
  req.field = field;
  next();
}

function addField(eventId, label, type, required, options) {
  db.prepare('INSERT INTO form_fields (event_id, label, type, required, options, position) VALUES (?, ?, ?, ?, ?, ?)')
    .run(eventId, label, type, required ? 1 : 0, options.length ? JSON.stringify(options) : null, nextPosition('form_fields', eventId));
}

router.get('/', (req, res) => {
  const fields = db.prepare('SELECT * FROM form_fields WHERE event_id = ? ORDER BY position, id').all(req.event.id);
  res.render('form_builder', { title: 'Registration form', step: 'form', fields, errors: [], values: {} });
});

router.post('/fields', (req, res) => {
  const label = (req.body.label || '').trim();
  const type = req.body.type;
  const options = parseOptions(req.body.options);
  const errors = [];

  if (!label) errors.push('Give the field a label');
  if (!FIELD_TYPES[type]) errors.push('Choose a field type');
  if (OPTION_TYPES.includes(type) && options.length < 2) errors.push('Dropdowns, radio buttons and checkboxes need at least two options');

  if (errors.length) {
    const fields = db.prepare('SELECT * FROM form_fields WHERE event_id = ? ORDER BY position, id').all(req.event.id);
    return res.status(400).render('form_builder', { title: 'Registration form', step: 'form', fields, errors, values: req.body });
  }

  addField(req.event.id, label, type, req.body.required, OPTION_TYPES.includes(type) ? options : []);
  res.redirect(`/events/${req.event.id}/form`);
});

router.post('/fields/preset', (req, res) => {
  const preset = PRESETS[req.body.preset];
  if (preset) addField(req.event.id, preset.label, preset.type, preset.required, preset.options || []);
  res.redirect(`/events/${req.event.id}/form`);
});

router.post('/fields/:fid/required', findField, (req, res) => {
  db.prepare('UPDATE form_fields SET required = ? WHERE id = ?').run(req.field.required ? 0 : 1, req.field.id);
  res.redirect(`/events/${req.event.id}/form`);
});

router.post('/fields/:fid/move', findField, (req, res) => {
  moveRow('form_fields', req.field.id, req.event.id, req.body.dir === 'up' ? 'up' : 'down');
  res.redirect(`/events/${req.event.id}/form`);
});

router.post('/fields/:fid/delete', findField, (req, res) => {
  db.prepare('DELETE FROM form_fields WHERE id = ?').run(req.field.id);
  res.redirect(`/events/${req.event.id}/form`);
});

module.exports = router;
