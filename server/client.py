# client_async.py
import asyncio
import websockets

async def listen(websocket):
    async for message in websocket:
        print("\nOther:", message)

async def send(websocket):
    loop = asyncio.get_event_loop()
    while True:
        # Non-blocking input
        msg = await loop.run_in_executor(None, input, "You: ")
        await websocket.send(msg)

async def chat():
    uri = "ws://localhost:6789"
    async with websockets.connect(uri) as websocket:
        await asyncio.gather(listen(websocket), send(websocket))

asyncio.run(chat())
