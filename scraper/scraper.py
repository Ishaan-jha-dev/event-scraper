import asyncio
import json
import requests
from datetime import datetime
from fastapi import FastAPI, BackgroundTasks
from playwright.async_api import async_playwright
from motor.motor_asyncio import AsyncIOMotorClient
import random

app = FastAPI(title="Event Scraper Microservice")

# MongoDB Configuration
MONGO_DETAILS = "mongodb://localhost:27017"
client = AsyncIOMotorClient(MONGO_DETAILS)
db = client.event_aggregator
events_collection = db.events

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
]

def get_random_ua():
    return random.choice(USER_AGENTS)

async def normalize_and_save(event_data):
    """Normalize and save event to MongoDB"""
    try:
        # Check if event already exists
        exists = await events_collection.find_one({"original_url": event_data["original_url"]})
        if not exists:
            event_data["city"] = event_data["city"].lower()
            await events_collection.insert_one(event_data)
            print(f"Saved: {event_data['title']}")
    except Exception as e:
        print(f"Error saving event: {e}")

# --- Scraper Implementations ---

async def scrape_luma(city: str):
    """Luma Scraper using Playwright to intercept JSON"""
    print(f"Starting Luma scrape for {city}...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(user_agent=get_random_ua())
        page = await context.new_page()
        
        events = []
        
        # Intercept network requests to find the event JSON
        async def handle_response(response):
            if "query/get-discover-events" in response.url:
                try:
                    data = await response.json()
                    # Parse Luma structure (Simplified representation)
                    for entry in data.get("entries", []):
                        event = entry.get("event", {})
                        if event:
                            events.append({
                                "title": event.get("name"),
                                "platform": "Luma",
                                "original_url": f"https://lu.ma/{event.get('url_key')}",
                                "city": city,
                                "date_time": datetime.fromisoformat(event.get("start_at").replace('Z', '+00:00')),
                                "location_details": event.get("geo_address_json", {}).get("full_address", "Remote"),
                                "price": "Check Site",
                                "image_url": event.get("cover_url")
                            })
                except:
                    pass

        page.on("response", handle_response)
        
        # Navigate to Luma Discover for the city
        await page.goto(f"https://lu.ma/discover?city={city}")
        await page.wait_for_timeout(5000) # Wait for requests to settle
        
        for event in events:
            await normalize_and_save(event)
            
        await browser.close()

async def scrape_district(city: str):
    """District Scraper mimicking internal API"""
    print(f"Starting District scrape for {city}...")
    # This URL is an example based on common District API patterns
    api_url = f"https://api.district.works/v1/events/search?city={city}"
    headers = {
        "User-Agent": get_random_ua(),
        "Accept": "application/json",
        "Referer": "https://district.works/"
    }
    
    try:
        response = requests.get(api_url, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            for ev in data.get("results", []):
                event = {
                    "title": ev.get("title"),
                    "platform": "District",
                    "original_url": f"https://district.works/events/{ev.get('slug')}",
                    "city": city,
                    "date_time": datetime.fromisoformat(ev.get("start_time").replace('Z', '+00:00')),
                    "location_details": ev.get("venue_name", "TBD"),
                    "price": ev.get("price_display", "Paid/Free"),
                }
                await normalize_and_save(event)
    except Exception as e:
        print(f"District Scrape Failed: {e}")

async def scrape_meetup(city: str):
    # Placeholder for Meetup GraphQL
    print(f"Meetup scraper for {city} - Logic to be implemented")
    pass

async def scrape_eventbrite(city: str):
    # Placeholder for Eventbrite JSON intercept
    print(f"Eventbrite scraper for {city} - Logic to be implemented")
    pass

async def scrape_bookmyshow(city: str):
    # Placeholder for BMS BeautifulSoup
    print(f"BMS scraper for {city} - Logic to be implemented")
    pass

@app.post("/scrape/{city}")
async def trigger_scrape(city: str, background_tasks: BackgroundTasks):
    """Trigger all scrapers in the background"""
    background_tasks.add_task(scrape_luma, city)
    background_tasks.add_task(scrape_district, city)
    # background_tasks.add_task(scrape_meetup, city)
    # background_tasks.add_task(scrape_eventbrite, city)
    # background_tasks.add_task(scrape_bookmyshow, city)
    return {"message": f"Scraping started for {city}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
