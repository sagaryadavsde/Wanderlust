const Joi = require('joi');
const listingSchema = Joi.object({ listing: Joi.object({
  title: Joi.string().trim().min(3).max(100).required(),
  description: Joi.string().trim().min(10).max(2000).required(),
  price: Joi.number().integer().min(1).max(10000000).required(),
  location: Joi.string().trim().min(2).max(100).required(),
  country: Joi.string().trim().min(2).max(100).required(),
  image: Joi.object({ filename: Joi.string().allow(''), url: Joi.string().custom((value, helpers) => {
    if (!value || /^https?:\/\//i.test(value) || /^data:image\/(?:jpeg|png|gif|webp);base64,[a-z0-9+/]+=*$/i.test(value)) return value;
    return helpers.error('string.uri');
  }, 'image URL or uploaded image data').allow('') }).optional()
}).required() });
const reviewSchema = Joi.object({ review: Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().trim().min(5).max(1000).required()
}).required() });
const bookingSchema = Joi.object({
  checkIn: Joi.date().required(), checkOut: Joi.date().required(),
  guests: Joi.number().integer().min(1).max(16).required()
});
module.exports = { listingSchema, reviewSchema, bookingSchema };
