const assert = require("node:assert/strict");
const { listingSchema: listingRequestSchema, reviewSchema: reviewRequestSchema, bookingSchema } = require("../schema");
const Listing = require("../models/listing");

const validListingRequest = { 
  listing: { title: "Cozy beach villa", description: "A comfortable stay close to the beach.", price: "1200", location: "Goa", country: "India", image: { url: "" } } };
assert.equal(listingRequestSchema.validate(validListingRequest).error, undefined, "valid listing request should pass Joi validation");
assert.equal(listingRequestSchema.validate({ listing: { ...validListingRequest.listing, image: { filename: "stay.png", url: "data:image/png;base64,aGVsbG8=" } } }).error, undefined, "uploaded image data URL should pass listing validation");
assert.ok(listingRequestSchema.validate({ listing: { ...validListingRequest.listing, price: "0" } }).error, "zero price should fail Joi validation");
const validReviewRequest = { review: { rating: "5", comment: "A wonderful stay!" } };
assert.equal(reviewRequestSchema.validate(validReviewRequest).error, undefined, "valid review request should pass Joi validation");
assert.ok(reviewRequestSchema.validate({ review: { rating: "7", comment: "bad" } }).error, "invalid review should fail Joi validation");
assert.equal(bookingSchema.validate({ checkIn: "2027-01-01", checkOut: "2027-01-03", guests: "2" }).error, undefined, "valid booking input should pass Joi validation");
assert.ok(bookingSchema.validate({ checkIn: "2027-01-01", checkOut: "2027-01-03", guests: "0" }).error, "invalid guest count should fail Joi validation");
async function runModelChecks() {
  const listing = new Listing({ title: "Cozy beach villa", description: "A comfortable stay close to the beach.", price: 1200, location: "Goa", country: "India", reviews: [{ author: "Sagar", rating: 5, comment: "A wonderful stay!" }] });
  await listing.validate();
  const invalidListing = new Listing({ title: "Bad", description: "short", price: 0, location: "Goa", country: "India", reviews: [{ author: "S", rating: 8, comment: "no" }] });
  await assert.rejects(invalidListing.validate(), "invalid listing/review should fail Mongoose validation");
  console.log("Smoke tests passed: listing, review, booking validation and Mongoose model validation.");
}
runModelChecks().catch(error => { console.error(error); process.exitCode = 1; });
