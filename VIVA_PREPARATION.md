# Wanderlust (Airbnb Clone) — Viva Preparation

## Project overview

Wanderlust is a student full-stack web application for browsing property listings. Visitors can search for stays, view details, create/edit/delete listings, and submit a review with a 1–5 star rating. Listing and review data are stored in MongoDB.

## Technology stack

- **HTML / EJS:** Page structure and server-rendered dynamic content.
- **CSS / Bootstrap:** Styling and responsive layout.
- **JavaScript:** Browser-side form validation.
- **Node.js:** JavaScript runtime for the backend.
- **Express.js:** HTTP server and route handling.
- **MongoDB:** Document database.
- **Mongoose:** Schemas, models, and database operations.
- **Joi:** Validates submitted request data before it reaches the database.
- **ejs-mate:** Provides reusable EJS layouts.
- **method-override:** Lets HTML forms send PUT and DELETE requests.

## How a request works

1. A visitor opens a page in the browser.
2. The browser sends an HTTP request to an Express route.
3. Express reads route parameters or form data.
4. Joi validates listing or review form data when applicable.
5. Mongoose reads or updates documents in MongoDB.
6. Express renders an EJS template with the data.
7. The browser receives HTML and displays the result.

## Main routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Redirect to all listings |
| GET | `/listings` | Display listings and search results |
| GET | `/listings/new` | Show the create-listing form |
| POST | `/listings` | Validate and create a listing |
| GET | `/listings/:id` | Show listing details and reviews |
| GET | `/listings/:id/edit` | Show the edit form |
| PUT | `/listings/:id` | Validate and update a listing |
| DELETE | `/listings/:id` | Delete a listing |
| POST | `/listings/:id/reviews` | Validate and add a review |

## Common viva questions and answers

### 1. What is the purpose of this project?
Wanderlust is a property-listing web application inspired by Airbnb. It demonstrates frontend design, backend routing, database integration, CRUD operations, validation, search, and a review feature.

### 2. What is CRUD?
CRUD stands for Create, Read, Update, and Delete. In this project, users can create new listings, view listings, edit their information, and delete them.

### 3. Why did you use Node.js?
Node.js allows JavaScript to run on the server. It lets us use JavaScript for backend logic and connect the application to a database.

### 4. What is Express.js?
Express.js is a web framework for Node.js. It simplifies route creation, request handling, middleware, and responses.

### 5. What is EJS?
EJS stands for Embedded JavaScript Templates. It allows JavaScript values and loops to be embedded in HTML, so the server can render dynamic pages using database data.

### 6. What is MongoDB?
MongoDB is a NoSQL document database that stores data in BSON documents. It suits this project because listing records can be represented as flexible documents.

### 7. What is Mongoose?
Mongoose is an ODM (Object Data Modeling) library for MongoDB and Node.js. It defines schemas and models and provides methods such as `find()`, `findById()`, `save()`, and `findByIdAndDelete()`.

### 8. Why is validation needed?
Validation prevents incomplete or invalid values from being stored. This project uses Joi for incoming request data and Mongoose schema validation as a second layer.

### 9. What is middleware?
Middleware is a function that runs during the request-response cycle. In this project, middleware parses form data, serves static files, overrides HTTP methods, validates requests, and handles errors.

### 10. Why use `method-override`?
Standard HTML forms support GET and POST directly. `method-override` allows forms to trigger PUT and DELETE routes, which represent update and delete operations more clearly.

### 11. How does search work?
The `/listings` route reads the `search` query parameter and searches listing titles, locations, and countries with a case-insensitive regular expression. Special regular-expression characters are escaped first.

### 12. What is `wrapAsync`?
It wraps asynchronous route handlers and passes rejected promises to Express error middleware, reducing repeated `try/catch` blocks.

### 13. What is error-handling middleware?
It is middleware with four parameters: `(err, req, res, next)`. It handles errors centrally and renders a consistent error page with an appropriate status code and message.

### 14. How are reviews stored?
Reviews are embedded subdocuments inside a listing document. Each review stores an author name, rating, comment, and creation date. The average rating is calculated from the listing's reviews when its detail page is rendered.

### 15. What would you improve in a production version?
I would add authentication and authorization, so only authorized users can manage listings and reviews. I would also add image uploads, booking availability, secure payment integration, CSRF protection, rate limiting, automated integration tests, and deployment monitoring.

## Demo checklist

- [ ] Start MongoDB.
- [ ] Start the application with `npm start`.
- [ ] Open `http://localhost:8080`.
- [ ] Search for a listing by title or location.
- [ ] Open a listing and inspect its details.
- [ ] Create a listing with valid data.
- [ ] Try invalid data and show validation feedback.
- [ ] Edit a listing and confirm the updated values.
- [ ] Submit a review and confirm it appears with its rating.
- [ ] Delete a test listing.
- [ ] Test an invalid URL and explain the custom error page.

## Important limitation to explain honestly

This is a college demonstration project. It currently has no user login, so review submission and listing management are not protected by account-based authorization. Do not present it as production-ready until authentication, authorization, and other security controls are implemented.
