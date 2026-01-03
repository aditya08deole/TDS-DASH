"""
ThingSpeak Service for Serverless Functions
Fetches sensor data from ThingSpeak API
"""
import os
import aiohttp
from typing import Optional, Dict
from datetime import datetime

THINGSPEAK_CHANNEL_ID = os.getenv("THINGSPEAK_CHANNEL_ID")
THINGSPEAK_READ_API_KEY = os.getenv("THINGSPEAK_READ_API_KEY")
THINGSPEAK_API_URL = "https://api.thingspeak.com/channels"

async def fetch_latest_data() -> Optional[Dict]:
    """
    Fetch latest sensor data from ThingSpeak
    
    Returns:
        dict: Sensor data with tds, temperature, voltage, timestamp
        None: If fetch fails
    """
    if not THINGSPEAK_CHANNEL_ID or not THINGSPEAK_READ_API_KEY:
        raise ValueError("ThingSpeak credentials not configured")
    
    url = f"{THINGSPEAK_API_URL}/{THINGSPEAK_CHANNEL_ID}/feeds/last.json"
    params = {'api_key': THINGSPEAK_READ_API_KEY}
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, params=params) as response:
                if response.status != 200:
                    return None
                
                data = await response.json()
                
                # Parse ThingSpeak response
                return {
                    'tds': float(data.get('field1', 0)),
                    'temperature': float(data.get('field2', 0)),
                    'voltage': float(data.get('field3', 0)),
                    'created_at': data.get('created_at', datetime.utcnow().isoformat()),
                    'entry_id': data.get('entry_id')
                }
    except Exception as e:
        print(f"Error fetching ThingSpeak data: {e}")
        return None

async def fetch_feed_data(results: int = 100) -> Optional[list]:
    """
    Fetch historical feed data from ThingSpeak
    
    Args:
        results: Number of results to fetch (max 8000)
        
    Returns:
        list: Historical data points
    """
    if not THINGSPEAK_CHANNEL_ID or not THINGSPEAK_READ_API_KEY:
        raise ValueError("ThingSpeak credentials not configured")
    
    url = f"{THINGSPEAK_API_URL}/{THINGSPEAK_CHANNEL_ID}/feeds.json"
    params = {
        'api_key': THINGSPEAK_READ_API_KEY,
        'results': min(results, 8000)
    }
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, params=params) as response:
                if response.status != 200:
                    return None
                
                data = await response.json()
                feeds = data.get('feeds', [])
                
                # Parse feed entries
                parsed_feeds = []
                for feed in feeds:
                    parsed_feeds.append({
                        'tds': float(feed.get('field1', 0)),
                        'temperature': float(feed.get('field2', 0)),
                        'voltage': float(feed.get('field3', 0)),
                        'created_at': feed.get('created_at'),
                        'entry_id': feed.get('entry_id')
                    })
                
                return parsed_feeds
    except Exception as e:
        print(f"Error fetching ThingSpeak feed: {e}")
        return None

async def get_channel_info() -> Optional[Dict]:
    """
    Get ThingSpeak channel information
    
    Returns:
        dict: Channel metadata
    """
    if not THINGSPEAK_CHANNEL_ID or not THINGSPEAK_READ_API_KEY:
        raise ValueError("ThingSpeak credentials not configured")
    
    url = f"{THINGSPEAK_API_URL}/{THINGSPEAK_CHANNEL_ID}.json"
    params = {'api_key': THINGSPEAK_READ_API_KEY}
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url, params=params) as response:
                if response.status != 200:
                    return None
                
                data = await response.json()
                return data
    except Exception as e:
        print(f"Error fetching channel info: {e}")
        return None
