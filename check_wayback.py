import requests
import json

url = "https://www.apple.com/105/media/us/airpods-pro/2019/1299e2f5_9206_4470_b28e_08307a42f19b/anim/sequence/large/01-hero-lightpass/0001.jpg"
api_url = f"https://archive.org/wayback/available?url={url}"

try:
    response = requests.get(api_url)
    data = response.json()
    if "archived_snapshots" in data and "closest" in data["archived_snapshots"]:
        print(f"Found snapshot: {data['archived_snapshots']['closest']['url']}")
    else:
        print("No snapshot found.")
except Exception as e:
    print(f"Error: {e}")
