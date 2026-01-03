"""
Telegram Service for Serverless Functions
Stateless Telegram bot integration
"""
import os
import aiohttp
from typing import List, Dict

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_API_URL = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}"

async def send_telegram_message(chat_id: str, message: str) -> Dict:
    """
    Send message to Telegram chat
    
    Args:
        chat_id: Telegram chat ID
        message: Message text (HTML formatted)
        
    Returns:
        dict: Delivery result
    """
    if not TELEGRAM_BOT_TOKEN:
        raise ValueError("TELEGRAM_BOT_TOKEN not configured")
    
    url = f"{TELEGRAM_API_URL}/sendMessage"
    payload = {
        'chat_id': chat_id,
        'text': message,
        'parse_mode': 'HTML'
    }
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload) as response:
                result = await response.json()
                
                if response.status == 200 and result.get('ok'):
                    return {
                        'chat_id': chat_id,
                        'success': True,
                        'message_id': result.get('result', {}).get('message_id')
                    }
                else:
                    return {
                        'chat_id': chat_id,
                        'success': False,
                        'error': result.get('description', 'Unknown error')
                    }
    except Exception as e:
        return {
            'chat_id': chat_id,
            'success': False,
            'error': str(e)
        }

async def send_telegram_alert(chat_ids: List[str], message: str) -> List[Dict]:
    """
    Send alert to multiple Telegram chats
    
    Args:
        chat_ids: List of Telegram chat IDs
        message: Alert message (HTML formatted)
        
    Returns:
        List[dict]: Delivery results for each chat
    """
    import asyncio
    
    tasks = [send_telegram_message(chat_id, message) for chat_id in chat_ids]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    
    # Convert exceptions to error dicts
    processed_results = []
    for i, result in enumerate(results):
        if isinstance(result, Exception):
            processed_results.append({
                'chat_id': chat_ids[i],
                'success': False,
                'error': str(result)
            })
        else:
            processed_results.append(result)
    
    return processed_results

def format_periodic_report(tds: float, temp: float, voltage: float, timestamp: str) -> str:
    """
    Format periodic water quality report
    
    Args:
        tds: TDS value in ppm
        temp: Temperature in Celsius
        voltage: Voltage reading
        timestamp: Reading timestamp
        
    Returns:
        str: Formatted HTML message
    """
    TDS_THRESHOLD = float(os.getenv("TDS_ALERT_THRESHOLD", 150))
    TEMP_THRESHOLD = float(os.getenv("TEMP_ALERT_THRESHOLD", 35))
    
    tds_safe = tds < TDS_THRESHOLD
    temp_safe = temp < TEMP_THRESHOLD
    overall_safe = tds_safe and temp_safe
    
    if overall_safe:
        status_icon = "✅"
        status_text = "SAFE"
        header_emoji = "🌊"
    else:
        status_icon = "⚠️"
        status_text = "ALERT"
        header_emoji = "🚨"
    
    message = f"""{header_emoji} <b>Water Quality Report - {status_text}</b>

{status_icon} <b>Current Readings:</b>
━━━━━━━━━━━━━━━━━━━━
💧 <b>TDS Level: {tds:.1f} ppm</b> {'✅' if tds_safe else '⚠️ HIGH'}
   Threshold: {TDS_THRESHOLD} ppm
   Status: {'Safe' if tds_safe else 'Exceeds safe limit'}

🌡️ <b>Temperature: {temp:.1f}°C</b> {'✅' if temp_safe else '⚠️ HIGH'}
   Threshold: {TEMP_THRESHOLD}°C
   Status: {'Normal' if temp_safe else 'Above normal'}

⚡ Voltage: {voltage:.2f}V
━━━━━━━━━━━━━━━━━━━━

📊 <b>Overall Status:</b> {'✅ Safe to Use' if overall_safe else '⚠️ Review Required'}

<i>Reading Time: {timestamp}</i>
<i>Next update in 15 minutes</i>"""
    
    return message
