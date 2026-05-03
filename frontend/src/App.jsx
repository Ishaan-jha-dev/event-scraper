import React, { useState, useEffect } from 'react';
import './App.css';

const EventCard = ({ event }) => {
  const formatDate = (dateStr) => {
    const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  const getPlatformColor = (platform) => {
    const colors = {
      'Luma': '#ff4d4d',
      'Meetup': '#ed1c40',
      'Eventbrite': '#f05537',
      'BookMyShow': '#ec1943',
      'District': '#000000'
    };
    return colors[platform] || '#666';
  };

  return (
    <div className="event-card">
      <div className="card-image">
        <img src={event.image_url || 'https://via.placeholder.com/300x150?text=Event'} alt={event.title} />
        <span className="platform-tag" style={{ backgroundColor: getPlatformColor(event.platform) }}>
          {event.platform}
        </span>
      </div>
      <div className="card-content">
        <p className="event-date">{formatDate(event.date_time)}</p>
        <h3 className="event-title">{event.title}</h3>
        <p className="event-location">📍 {event.location_details}</p>
        <div className="card-footer">
          <span className="event-price">{event.price === '0' || event.price === 0 ? 'Free' : event.price}</span>
          <a href={event.original_url} target="_blank" rel="noopener noreferrer" className="btn-view">
            View Details
          </a>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [city, setCity] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchedCity, setSearchedCity] = useState('');

  const fetchEvents = async (cityName) => {
    if (!cityName) return;
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/events?city=${cityName}`);
      const data = await response.json();
      setEvents(data.events || []);
      setSearchedCity(cityName);
      
      if (data.events.length === 0) {
        // Scraper was triggered, maybe poll or notify
        console.log("Scraper triggered, results will appear soon.");
      }
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(city);
  };

  return (
    <div className="app-container">
      <header className="hero">
        <div className="hero-content">
          <h1>Find Your Next <span className="highlight">Experience</span></h1>
          <p>Discover tech, startup, and entertainment events across India.</p>
          
          <form onSubmit={handleSearch} className="search-container">
            <input 
              type="text" 
              placeholder="Enter city (e.g., Bangalore, Mumbai)..." 
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="search-button">
              {loading ? 'Searching...' : 'Explore'}
            </button>
          </form>
        </div>
      </header>

      <main className="results-section">
        {searchedCity && (
          <div className="results-header">
            <h2>{loading ? 'Fetching events...' : `Events in ${searchedCity}`}</h2>
            <p>{events.length} events found</p>
          </div>
        )}

        {events.length > 0 ? (
          <div className="events-grid">
            {events.map((event, index) => (
              <EventCard key={event._id || index} event={event} />
            ))}
          </div>
        ) : searchedCity && !loading ? (
          <div className="no-results">
            <p>No events found yet. We've triggered our scrapers, please check back in a minute!</p>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default App;
