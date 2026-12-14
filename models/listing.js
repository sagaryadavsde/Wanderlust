const mongoose = require("mongoose");
const { Schema } = mongoose;

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80";

const reviewSchema = new Schema({
    author: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
});

const listingSchema = new Schema({
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    image: {
        filename: { type: String, default: "listingimage" },
        url: { type: String, default: DEFAULT_IMAGE, trim: true },
    },
    price: { type: Number, required: true, min: 1 },
    location: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    reviews: { type: [reviewSchema], default: [] },
    owner: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

// Keep old records and blank image fields displayable.
listingSchema.pre("validate", function () {
    if (!this.image || !this.image.url || !this.image.url.trim()) {
        this.image = { ...(this.image?.toObject?.() || this.image || {}), url: DEFAULT_IMAGE };
    }
});

module.exports = mongoose.model("Listing", listingSchema);
