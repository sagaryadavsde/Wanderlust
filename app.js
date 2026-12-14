require('dotenv').config();
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const Listing = require('./models/listing');
const User = require('./models/user');
const Booking = require('./models/booking');
const wrapAsync = require('./utils/wrapAsync');
const ExpressError = require('./utils/ExpressError');
const { listingSchema, reviewSchema, bookingSchema } = require('./schema');

// Listing images are saved as local files so the app does not need an external upload service.
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const multipartListingUpload = (req, res, next) => {
  if (!req.is('multipart/form-data')) return next();
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(req.headers['content-type'] || '');
  if (!boundaryMatch) return next(new ExpressError(400, 'Invalid upload form.'));
  const maxRequestSize = MAX_IMAGE_SIZE + 512 * 1024;
  const boundary = `--${(boundaryMatch[1] || boundaryMatch[2]).trim()}`;
  const chunks = []; let size = 0; let tooLarge = Number(req.headers['content-length']) > maxRequestSize;
  req.on('data', chunk => {
    size += chunk.length;
    if (size > maxRequestSize) tooLarge = true;
    if (!tooLarge) chunks.push(chunk);
  });
  req.on('end', () => {
    if (tooLarge) return next(new ExpressError(413, 'The image must be 5 MB or smaller.'));
    const body = {};
    let uploadedImage = null;
    const raw = Buffer.concat(chunks).toString('binary');
    for (const part of raw.split(boundary).slice(1)) {
      if (part.startsWith('--')) continue;
      // Strip only the CRLF before the next boundary from the content below. Do not
      // strip it here too, or valid file bytes ending in CRLF would be lost.
      const section = part.replace(/^\r\n/, '');
      const divider = section.indexOf('\r\n\r\n');
      if (divider < 0) continue;
      const headers = section.slice(0, divider);
      const content = section.slice(divider + 4).replace(/\r\n$/, '');
      const disposition = /content-disposition:\s*form-data;([^\r\n]*)/i.exec(headers);
      if (!disposition) continue;
      const name = /(?:^|;)\s*name="([^"]+)"/i.exec(disposition[1])?.[1];
      const filename = /(?:^|;)\s*filename="([^"]*)"/i.exec(disposition[1])?.[1];
      if (!name) continue;
      if (filename !== undefined) {
        if (!filename) continue;
        const data = Buffer.from(content, 'binary');
        const type = /content-type:\s*([^\r\n]+)/i.exec(headers)?.[1]?.trim().toLowerCase() || '';
        if (data.length > MAX_IMAGE_SIZE) return next(new ExpressError(413, 'The image must be 5 MB or smaller.'));
        if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(type)) return next(new ExpressError(400, 'Choose a JPG, PNG, GIF, or WebP image.'));
        uploadedImage = { filename: path.basename(filename), type, data };
      } else {
        const match = /^listing\[([^\]]+)\]$/.exec(name);
        if (match) body.listing = { ...(body.listing || {}), [match[1]]: Buffer.from(content, 'binary').toString('utf8') };
      }
    }
    req.body = body;
    req.uploadedListingImage = uploadedImage;
    next();
  });
  req.on('error', next);
};

const PORT = process.env.PORT || 8080;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/wanderlust';
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-this-secret-before-deployment';
app.engine('ejs', ejsMate);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  name: 'wanderlust.sid', secret: SESSION_SECRET, resave: false, saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: MONGO_URL, collectionName: 'sessions' }),
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 24 * 7 }
}));
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.success = req.session.success || null;
  res.locals.error = req.session.error || null;
  delete req.session.success; delete req.session.error;
  res.locals.formatMoney = value => Number(value || 0).toLocaleString('en-IN');
  next();
});
// Run multipart parsing after sessions and template locals so upload errors render normally.
app.use(multipartListingUpload);
const flash = (req, type, message) => { req.session[type] = message; };
const requireLogin = (req, res, next) => {
  if (!req.session.user) { flash(req, 'error', 'Please log in to continue.'); return res.redirect('/login'); }
  next();
};
const requireOwnerOrAdmin = (resourceOwnerId) => (req, res, next) => {
  const user = req.session.user;
  if (user && (user.role === 'admin' || (resourceOwnerId && String(resourceOwnerId) === user.id))) return next();
  return next(new ExpressError(403, 'You are not authorized to perform this action.'));
};
const validateListing = (req, res, next) => { const { error } = listingSchema.validate(req.body); if (error) return next(new ExpressError(400, error.details.map(d => d.message).join(', '))); next(); };
const validateReview = (req, res, next) => { const { error } = reviewSchema.validate(req.body); if (error) return next(new ExpressError(400, error.details.map(d => d.message).join(', '))); next(); };
const validateBooking = (req, res, next) => { const { error } = bookingSchema.validate(req.body); if (error) return next(new ExpressError(400, error.details.map(d => d.message).join(', '))); next(); };
const loadListing = wrapAsync(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id).populate('owner', 'username');
  if (!listing) return next(new ExpressError(404, 'Listing not found.'));
  res.locals.listing = listing; next();
});
const dateOnly = value => { const d = new Date(value); d.setUTCHours(0, 0, 0, 0); return d; };
const saveListingImage = async image => {
  const extensionByType = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp' };
  const storedFilename = `${crypto.randomUUID()}${extensionByType[image.type]}`;
  const uploadDirectory = path.join(__dirname, 'public', 'uploads');
  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(path.join(uploadDirectory, storedFilename), image.data, { flag: 'wx' });
  return { filename: image.filename, url: `/uploads/${storedFilename}` };
};

app.get('/', (req, res) => res.redirect('/listings'));
app.get('/listings', wrapAsync(async (req, res) => {
  const search = (req.query.search || '').trim();
  const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = search ? { $or: [ { title: { $regex: safeSearch, $options: 'i' } }, { location: { $regex: safeSearch, $options: 'i' } }, { country: { $regex: safeSearch, $options: 'i' } } ] } : {};
  const allListings = await Listing.find(filter).sort({ _id: -1 });
  res.render('listings/index', { allListings, search });
}));
app.get('/signup', (req, res) => res.render('users/signup'));
app.post('/signup', wrapAsync(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) { flash(req, 'error', 'Username must be 3–30 characters and contain only letters, numbers, or underscores.'); return res.redirect('/signup'); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { flash(req, 'error', 'Enter a valid email address.'); return res.redirect('/signup'); }
  if (password.length < 8) { flash(req, 'error', 'Password must contain at least 8 characters.'); return res.redirect('/signup'); }
  if (await User.findOne({ $or: [{ username }, { email }] })) { flash(req, 'error', 'That username or email is already registered.'); return res.redirect('/signup'); }
  const passwordHash = await bcrypt.hash(password, 12);
  const isAdmin = process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase();
  const user = await User.create({ username, email, passwordHash, role: isAdmin ? 'admin' : 'user' });
  req.session.user = { id: String(user._id), username: user.username, email: user.email, role: user.role };
  flash(req, 'success', 'Welcome to Wanderlust! Your account is ready.'); res.redirect('/listings');
}));
app.get('/login', (req, res) => res.render('users/login', { returnTo: req.query.returnTo || '' }));
app.post('/login', wrapAsync(async (req, res) => {
  const identity = String(req.body.identity || '').trim();
  const user = await User.findOne({ $or: [{ email: identity.toLowerCase() }, { username: identity }] });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) { flash(req, 'error', 'Invalid username/email or password.'); return res.redirect('/login'); }
  req.session.user = { id: String(user._id), username: user.username, email: user.email, role: user.role };
  const target = String(req.body.returnTo || '');
  flash(req, 'success', `Welcome back, ${user.username}!`);
  res.redirect(target.startsWith('/') && !target.startsWith('//') ? target : '/listings');
}));
app.post('/logout', requireLogin, (req, res, next) => req.session.destroy(err => { if (err) return next(err); res.clearCookie('wanderlust.sid'); res.redirect('/listings'); }));

app.get('/listings/new', requireLogin, (req, res) => res.render('listings/new'));
app.post('/listings', requireLogin, validateListing, wrapAsync(async (req, res) => {
  const listing = new Listing(req.body.listing); listing.owner = req.session.user.id;
  if (req.uploadedListingImage) listing.image = await saveListingImage(req.uploadedListingImage);
  await listing.save(); flash(req, 'success', 'Your stay has been published.'); res.redirect(`/listings/${listing._id}`);
}));
app.get('/listings/:id', loadListing, (req, res) => res.render('listings/show', { listing: res.locals.listing }));
app.get('/listings/:id/edit', requireLogin, loadListing, (req, res, next) => requireOwnerOrAdmin(res.locals.listing.owner?._id || res.locals.listing.owner)(req, res, next), (req, res) => res.render('listings/edit', { listing: res.locals.listing }));
app.put('/listings/:id', requireLogin, loadListing, (req, res, next) => requireOwnerOrAdmin(res.locals.listing.owner?._id || res.locals.listing.owner)(req, res, next), validateListing, wrapAsync(async (req, res) => {
  const listing = res.locals.listing; Object.assign(listing, req.body.listing);
  if (req.uploadedListingImage) listing.image = await saveListingImage(req.uploadedListingImage);
  await listing.save(); flash(req, 'success', 'Listing updated successfully.'); res.redirect(`/listings/${listing._id}`);
}));
app.delete('/listings/:id', requireLogin, loadListing, (req, res, next) => requireOwnerOrAdmin(res.locals.listing.owner?._id || res.locals.listing.owner)(req, res, next), wrapAsync(async (req, res) => {
  const listing = res.locals.listing; await Booking.updateMany({ listing: listing._id, status: 'confirmed' }, { status: 'cancelled' }); await listing.deleteOne(); flash(req, 'success', 'Listing deleted.'); res.redirect('/listings');
}));
app.post('/listings/:id/reviews', requireLogin, loadListing, validateReview, wrapAsync(async (req, res) => {
  const listing = res.locals.listing;
  listing.reviews.push({ author: req.session.user.username, rating: req.body.review.rating, comment: req.body.review.comment });
  await listing.save(); flash(req, 'success', 'Thanks for sharing your review.'); res.redirect(`/listings/${listing._id}#reviews`);
}));

app.post('/listings/:id/bookings', requireLogin, loadListing, validateBooking, wrapAsync(async (req, res) => {
  const listing = res.locals.listing;
  const checkIn = dateOnly(req.body.checkIn); const checkOut = dateOnly(req.body.checkOut); const today = dateOnly(new Date());
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkIn < today || checkOut <= checkIn) { flash(req, 'error', 'Choose valid dates. Check-in cannot be in the past and check-out must be after check-in.'); return res.redirect(`/listings/${listing._id}`); }
  if (listing.owner && String(listing.owner._id || listing.owner) === req.session.user.id) { flash(req, 'error', 'You cannot book your own listing.'); return res.redirect(`/listings/${listing._id}`); }
  const overlap = await Booking.findOne({ listing: listing._id, status: 'confirmed', checkIn: { $lt: checkOut }, checkOut: { $gt: checkIn } });
  if (overlap) { flash(req, 'error', 'Those dates are already booked. Please choose different dates.'); return res.redirect(`/listings/${listing._id}`); }
  const nights = Math.round((checkOut - checkIn) / 86400000); const guests = Number(req.body.guests);
  const booking = await Booking.create({ listing: listing._id, guest: req.session.user.id, checkIn, checkOut, guests, nights, totalPrice: nights * Number(listing.price) });
  flash(req, 'success', 'Booking confirmed! This college demo does not process real payments.'); res.redirect(`/bookings/${booking._id}`);
}));
app.get('/bookings', requireLogin, wrapAsync(async (req, res) => {
  const bookings = await Booking.find({ guest: req.session.user.id }).populate('listing').sort({ createdAt: -1 });
  res.render('bookings/index', { bookings });
}));
app.get('/bookings/:id', requireLogin, wrapAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id).populate('listing').populate('guest', 'username email');
  if (!booking) return next(new ExpressError(404, 'Booking not found.'));
  if (String(booking.guest._id) !== req.session.user.id && req.session.user.role !== 'admin') return next(new ExpressError(403, 'You cannot view another guest’s booking.'));
  res.render('bookings/show', { booking });
}));
app.patch('/bookings/:id/cancel', requireLogin, wrapAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return next(new ExpressError(404, 'Booking not found.'));
  if (String(booking.guest) !== req.session.user.id && req.session.user.role !== 'admin') return next(new ExpressError(403, 'You cannot cancel another guest’s booking.'));
  if (booking.status === 'confirmed') { booking.status = 'cancelled'; await booking.save(); }
  flash(req, 'success', 'Booking cancelled.'); res.redirect('/bookings');
}));

app.get('/health', (req, res) => res.json({ status: 'ok', app: 'Wanderlust' }));
app.all('/{*splat}', (req, res, next) => next(new ExpressError(404, 'Page not found. Please check the URL.')));
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500; let message = err.message || 'Something went wrong!';
  if (err.name === 'CastError') { statusCode = 400; message = 'Invalid ID in the URL.'; }
  if (err.name === 'ValidationError') { statusCode = 400; message = err.message; }
  if (err.code === 11000) { statusCode = 409; message = 'That username or email is already registered.'; }
  console.error(`[${statusCode}] ${req.method} ${req.originalUrl}: ${message}`);
  res.status(statusCode).render('error.ejs', { statusCode, message });
});

mongoose.connect(MONGO_URL).then(() => {
  console.log('Connected to MongoDB (wanderlust)');
  app.listen(PORT, () => console.log(`Wanderlust is running at http://localhost:${PORT}`));
}).catch(err => { console.error('Could not connect to MongoDB. Check that MongoDB is running and MONGO_URL is correct.', err.message); process.exit(1); });
