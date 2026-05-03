const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const axios = require('axios');

/**
 * @route GET /api/events?city=bangalore
 * @desc Fetch all events for a specific city. Triggers scraper if data is stale/missing.
 */
router.get('/', async (req, res) => {
  try {
    const { city } = req.query;

    if (!city) {
      return res.status(400).json({ message: 'City parameter is required' });
    }

    const normalizedCity = city.toLowerCase();

    // Query MongoDB for events in this city
    // Using regex for a bit more flexibility, though direct match is fine since we normalize
    const events = await Event.find({
      city: normalizedCity
    }).sort({ date_time: 1 });

    // If no events found, optionally trigger the scraper microservice
    if (events.length === 0) {
      try {
        // Trigger Python microservice (running on port 8000)
        // We don't await the full scrape to keep response fast, 
        // but we notify the user that data is being fetched.
        axios.post(`http://localhost:8000/scrape/${normalizedCity}`);
      } catch (err) {
        console.error('Failed to trigger scraper:', err.message);
      }
    }

    res.json({
      count: events.length,
      city: normalizedCity,
      events: events
    });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;
