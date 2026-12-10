require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const db = require('./db');
const helpers = require('./helpers');
const { requireLogin, loadEvent } = require('./middleware');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }
}));

app.use((req, res, next) => {
  res.locals.org = req.session.orgId
    ? db.prepare('SELECT id, name, logo FROM organizations WHERE id = ?').get(req.session.orgId)
    : null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  res.locals.h = helpers;
  next();
});

app.use('/', require('./routes/public'));
app.use('/', require('./routes/auth'));
app.use('/dashboard', requireLogin, require('./routes/dashboard'));
app.use('/events', requireLogin, require('./routes/events'));

app.use('/events/:id', requireLogin, loadEvent);
app.use('/events/:id', require('./routes/manage'));
app.use('/events/:id/page', require('./routes/page'));
app.use('/events/:id/form', require('./routes/form'));
app.use('/events/:id/tickets', require('./routes/tickets'));
app.use('/events/:id/participants', require('./routes/participants'));

app.use((req, res) => {
  res.status(404).render('error', { message: 'That page does not exist' });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message.startsWith('Only PNG')) {
    req.session.flash = { type: 'error', message: err.message };
    return res.redirect(req.get('referer') || '/');
  }
  console.error(err);
  res.status(500).render('error', { message: 'Something went wrong on our side' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Mela is running at http://localhost:${port}`));
