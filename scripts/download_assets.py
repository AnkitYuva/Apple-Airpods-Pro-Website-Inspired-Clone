import os
import requests
import time
from concurrent.futures import ThreadPoolExecutor

# Base URL for Wayback Machine API
WAYBACK_API = "https://archive.org/wayback/available"

# Apple's original base URL
APPLE_BASE = "https://www.apple.com/105/media/us/airpods-pro/2019/1299e2f5_9206_4470_b28e_08307a42f19b/anim/sequence/large/"

# Asset definitions
assets = {
    "01-hero-lightpass": {
        "range": (1, 148),
        "pad": 4,
        "ext": ".jpg"
    },
    "02-head-bob-turn": {
        "range": (1, 132),
        "pad": 4,
        "ext": ".jpg"
    },
    "04-explode-tips": ["0000.jpg", "0080.jpg", "0138.jpg"],
    "05-flip-for-nc": ["0026.jpg", "0054.jpg"],
    "06-transparency-head": ["0008.jpg"]
}

session = requests.Session()
wayback_cache = {}

def get_wayback_url(original_url, folder):
    if folder in wayback_cache:
        # Predict the URL based on thecached timestamp
        # Format: http://web.archive.org/web/TIMESTAMP/ORIGINAL_URL
        timestamp, base_pattern = wayback_cache[folder]
        filename = os.path.basename(original_url)
        return f"http://web.archive.org/web/{timestamp}id_/{APPLE_BASE}{folder}/{filename}"

    try:
        response = session.get(WAYBACK_API, params={"url": original_url}, timeout=10)
        data = response.json()
        if "archived_snapshots" in data and "closest" in data["archived_snapshots"]:
            wayback_url = data["archived_snapshots"]["closest"]["url"]
            # Extract timestamp
            # http://web.archive.org/web/20210515132205/https://...
            parts = wayback_url.split("/web/")
            timestamp = parts[1].split("/")[0]
            # Store it
            wayback_cache[folder] = (timestamp, wayback_url)
            # Return with id_ modifier
            return wayback_url.replace(f"/web/{timestamp}/", f"/web/{timestamp}id_/")
    except Exception as e:
        print(f"Error fetching wayback URL for {original_url}: {e}")
    return None

def download_file(url, filepath, folder):
    if os.path.exists(filepath) and os.path.getsize(filepath) > 0:
        return

    wayback_url = get_wayback_url(url, folder)
    if not wayback_url:
        print(f"Failed to find snapshot for {url}")
        return

    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = session.get(wayback_url, timeout=30)
            if response.status_code == 200:
                os.makedirs(os.path.dirname(filepath), exist_ok=True)
                with open(filepath, "wb") as f:
                    f.write(response.content)
                print(f"Downloaded: {filepath}")
                return
            else:
                print(f"Failed {wayback_url}: status {response.status_code} (Attempt {attempt+1})")
        except Exception as e:
            pass
        time.sleep(1)

def main():
    # Stop the other process if it's still running (it's in the background)
    # Actually, it's easier to just let it finish if it's not hurting anyone, 
    # but since we're overwriting files, we should be careful.
    
    all_tasks = []
    for folder, items in assets.items():
        print(f"Preparing {folder}...")
        local_dir = os.path.join("assets", "images", folder)
        
        file_list = []
        if isinstance(items, dict):
            start, end = items["range"]
            pad = items["pad"]
            ext = items["ext"]
            for i in range(start, end):
                file_list.append(f"{str(i).zfill(pad)}{ext}")
        else:
            file_list = items

        for filename in file_list:
            original_url = f"{APPLE_BASE}{folder}/{filename}"
            local_path = os.path.join(local_dir, filename)
            all_tasks.append((original_url, local_path, folder))
    
    print(f"Total files to process: {len(all_tasks)}")
    
    # Sequential for the first file in each folder to populate cache
    # Then parallel for the rest.
    
    with ThreadPoolExecutor(max_workers=5) as executor:
        for original_url, local_path, folder in all_tasks:
            executor.submit(download_file, original_url, local_path, folder)

if __name__ == "__main__":
    main()
