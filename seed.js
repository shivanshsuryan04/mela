require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');
const { uniqueSlug, newRegCode } = require('./helpers');

if (db.prepare('SELECT 1 FROM organizations WHERE email = ?').get('demo@mela.test')) {
  console.log('Demo data already exists');
  process.exit(0);
}

const orgId = db.prepare(`
  INSERT INTO organizations (name, email, phone, password_hash, description)
  VALUES (?, ?, ?, ?, ?)
`).run('Delhi Coders Club', 'demo@mela.test', '9876543210', bcrypt.hashSync('demo1234', 10), 'A student club that runs coding events').lastInsertRowid;

const eventId = db.prepare(`
  INSERT INTO events (org_id, slug, name, description, category, event_date, start_time, end_time, mode, venue,
    organizer_name, contact_email, contact_phone, headline, highlights, status, max_registrations, theme_color)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  orgId, uniqueSlug('TechFest 2027'), 'TechFest 2027',
  'A one day festival of talks, workshops and a 6 hour hackathon for college students.',
  'Hackathon', '2027-02-20', '09:30', '17:30', 'offline', 'Seminar Hall, North Campus, Delhi',
  'Delhi Coders Club', 'hello@delhicoders.test', '9876543210',
  'Build something in six hours',
  'Free entry for students\nLunch included\nCertificates for every participant',
  'published', 150, '#0e6b6f'
).lastInsertRowid;

const addSection = db.prepare('INSERT INTO sections (event_id, type, title, body, position) VALUES (?, ?, ?, ?, ?)');
addSection.run(eventId, 'about', 'About the Event', 'TechFest is our yearly meetup for students who like to build things.\nCome alone or bring a team of up to four.', 0);
addSection.run(eventId, 'schedule', 'Event Schedule', '09:30 AM | Registration and tea\n10:30 AM | Keynote\n11:30 AM | Hackathon begins\n05:00 PM | Demos and prizes', 1);
addSection.run(eventId, 'speakers', 'Speakers and Guests', 'Riya Sharma | Backend engineer\nAman Verma | Open source maintainer', 2);
addSection.run(eventId, 'faqs', 'FAQs', 'Do I need a team? | No, you can form one on the day\nIs there any fee? | No, registration is free', 3);
addSection.run(eventId, 'venue', 'Venue Details', 'Seminar Hall, North Campus. Nearest metro: Vidhan Sabha.', 4);

const addField = db.prepare('INSERT INTO form_fields (event_id, label, type, required, options, position) VALUES (?, ?, ?, ?, ?, ?)');
addField.run(eventId, 'Phone number', 'phone', 1, null, 0);
addField.run(eventId, 'College / University', 'text', 1, null, 1);
addField.run(eventId, 'Year of study', 'dropdown', 0, JSON.stringify(['1st year', '2nd year', '3rd year', '4th year']), 2);

const addTicket = db.prepare('INSERT INTO tickets (event_id, name, quantity) VALUES (?, ?, ?)');
const general = addTicket.run(eventId, 'General', 100).lastInsertRowid;
const student = addTicket.run(eventId, 'Student Pass', 40).lastInsertRowid;

const addReg = db.prepare('INSERT INTO registrations (reg_code, event_id, ticket_id, name, email, answers) VALUES (?, ?, ?, ?, ?, ?)');
[
  ['Neha Gupta', 'neha@example.com', student, { 'Phone number': '9811122233', 'College / University': 'DTU', 'Year of study': '2nd year' }],
  ['Karan Singh', 'karan@example.com', student, { 'Phone number': '9899900011', 'College / University': 'IIIT Delhi', 'Year of study': '3rd year' }],
  ['Sana Khan', 'sana@example.com', general, { 'Phone number': '9810055566', 'College / University': 'Delhi University' }]
].forEach(([name, email, ticket, answers]) => addReg.run(newRegCode(), eventId, ticket, name, email, JSON.stringify(answers)));

console.log('Demo data created. Log in with demo@mela.test / demo1234');
