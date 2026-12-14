# Wanderlust — Airbnb-inspired Full-Stack College Project
## Live Demo
https://wanderlust-wpoi.onrender.com

A Node.js, Express, EJS, and MongoDB property-rental demo with customer accounts, host listings, authorization, reservations, reviews, and search.

## Features
- Browse and search stays by title, location, or country.
- Sign up and log in with username/email and password (bcrypt password hashing).
- Session-based authentication with MongoDB-backed sessions.
- Host users can create listings; only the listing owner or an admin can edit/delete them.
- Customers can reserve a stay with check-in/check-out dates and guest count.
- Server checks invalid dates and overlapping reservations before confirming a booking.
- View personal bookings and cancel a reservation; guests cannot view/cancel other users' bookings.
- Authenticated customers can submit star ratings and reviews.
- Responsive EJS/Bootstrap interface, validation, and error pages.

## Requirements
- Node.js 20+ (Node.js 22 LTS recommended)
- MongoDB 7+ running locally, or a MongoDB connection string

## Run on macOS
1. Extract the ZIP and open the `airbnb clone` folder in VS Code.
2. Install dependencies: `npm install`
3. (If using Homebrew MongoDB) start it with `brew services start mongodb-community@7.0`.
4. Optional: copy `.env.example` to `.env`, set `MONGO_URL`, a long `SESSION_SECRET`, and `ADMIN_EMAIL`. The app loads `.env` automatically. Change the session secret before deployment.
5. Start the app: `npm start`
6. Open `http://localhost:8080`.

## Deploy on Render

Create a Node.js Web Service connected to this repository. Use `npm install` as the build command and `npm start` as the start command. Render sets `NODE_ENV=production` for Node.js services and supplies `PORT` automatically. Add `MONGO_URL` (your MongoDB Atlas connection string) and a long, unique `SESSION_SECRET` in the service's Environment settings. Do not commit `.env` or paste secret values into source files.

For Atlas connectivity, add the Render service's outbound IP ranges to the Atlas project's Network Access list. Uploaded listing images are saved in MongoDB so they continue working after a Render restart or redeploy.

To make the admin account, set `ADMIN_EMAIL` before starting the app, then sign up using that exact email. Admin role is assigned only at account creation; do not expose this setting publicly.

## Seed demo listings
Run `npm run seed` only if you want to add the included sample listings. Existing sample listings have no owner, so only an admin can edit/delete those; newly created listings belong to their creator.

## Important demo limitations
- This is a college project, not a production booking platform.
- Booking confirmation is simulated. There is **no real payment gateway**, refund flow, email/SMS notification, identity verification, or host availability calendar.
- For deployment, set a strong secret, enable HTTPS, use secure MongoDB credentials, add rate limiting/CSRF protection, and review privacy/security requirements.
- The in-app “admin” role is assigned through `ADMIN_EMAIL` during signup. Never leave the example value configured on a public deployment.

## Tests
Run `npm test` for syntax/template/smoke checks. To fully test booking and account flows, start MongoDB and run the app locally.
