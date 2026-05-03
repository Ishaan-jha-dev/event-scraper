const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  platform: {
    type: String,
    enum: ['Luma', 'Meetup', 'Eventbrite', 'BookMyShow', 'District'],
    required: true
  },
  original_url: {
    type: String,
    required: true,
    unique: true
  },
  city: {
    type: String,
    required: true,
    lowercase: true,
    index: true
  },
  date_time: {
    type: Date,
    required: true
  },
  location_details: {
    type: String,
    default: 'Online / TBD'
  },
  price: {
    type: mongoose.Schema.Types.Mixed, // Can be String or Number
    default: 'Free'
  },
  image_url: {
    type: String
  },
  description: {
    type: String
  },
  scraped_at: {
    type: Date,
    default: Date.now
  }
});

// Create a text index for faster city and title searches
EventSchema.index({ city: 'text', title: 'text' });

module.exports = mongoose.model('Event', EventSchema);
