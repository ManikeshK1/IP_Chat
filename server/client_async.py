# client_async.py
import asyncio
import websockets
import json
import base64
import os

async def listen(websocket):
    async for message in websocket:
        try:
            data = json.loads(message)
            if data.get("system"):
                print(f"[system] {data['message']}")
            elif data.get("type") == "file":
                print(f"[file] {data['username']} sent {data['filename']} ({data.get('size',0)} bytes). Use GUI to download.")
            else:
                print(f"{data['username']}: {data.get('message')}")
        except:
            print(message)

async def send(websocket, username):
    loop = asyncio.get_event_loop()
    while True:
        msg = await loop.run_in_executor(None, input, "")
        if msg.startswith("/file "):
            path = msg.split(" ", 1)[1].strip()
            if not os.path.exists(path):
                print("File not found:", path)
                continue
            with open(path, "rb") as f:
                b = f.read()
            data_b64 = base64.b64encode(b).decode("ascii")
            mime = "application/octet-stream"
            filename = os.path.basename(path)
            payload = {
                "type": "file",
                "username": username,
                "filename": filename,
                "mime": mime,
                "size": len(b),
                # include as data URL so frontend can download directly
                "data": f"data:{mime};base64,{data_b64}"
            }
            await websocket.send(json.dumps(payload))
            print("File sent:", filename)
        else:
            await websocket.send(msg)

async def chat():
    uri = "ws://localhost:6789"
    async with websockets.connect(uri, max_size=None) as websocket:
        username = input("Enter your username: ")
        await websocket.send(username)
        await asyncio.gather(listen(websocket), send(websocket, username))

if __name__ == "__main__":
    asyncio.run(chat())
