# server.py
import asyncio
import websockets
import json

USER_COLORS = ["#fb1803ff", "#4800ffff", "#00ff04ff", "#e5ff00ff", "#e600ffff"]

connected_clients = {}  # websocket -> username
username_color_map = {}  # username -> color

async def handler(websocket):
    username = await websocket.recv()
    connected_clients[websocket] = username

    # Assign color
    if username not in username_color_map:
        used_colors = set(username_color_map.values())
        available_colors = [c for c in USER_COLORS if c not in used_colors]
        username_color_map[username] = available_colors[0] if available_colors else "#cccccc"
    user_color = username_color_map[username]

    # Broadcast join message
    join_msg = json.dumps({
        "system": True,
        "message": f"{username} joined the chat"
    })
    # send join to all
    for client in list(connected_clients.keys()):
        try:
            await client.send(join_msg)
        except:
            pass

    try:
        async for message in websocket:
            # message could be plain text or JSON text
            try:
                parsed = json.loads(message)
            except:
                # treat as simple text message
                parsed = {
                    "username": username,
                    "color": user_color,
                    "message": message
                }

            # If client didn't include username/color (e.g. file messages), ensure they're set
            if isinstance(parsed, dict):
                if "username" not in parsed:
                    parsed["username"] = username
                if "color" not in parsed:
                    parsed["color"] = user_color

            msg_data = json.dumps(parsed)

            disconnected = []
            for client in list(connected_clients.keys()):
                try:
                    await client.send(msg_data)
                except:
                    disconnected.append(client)
            for d in disconnected:
                if d in connected_clients:
                    del connected_clients[d]

    except websockets.exceptions.ConnectionClosed:
        print(f"{username} disconnected")

    finally:
        if websocket in connected_clients:
            del connected_clients[websocket]
        leave_msg = json.dumps({
            "system": True,
            "message": f"{username} left the chat"
        })
        for client in list(connected_clients.keys()):
            try:
                await client.send(leave_msg)
            except:
                pass

async def main():
    # max_size=None disables the default message size limit (use carefully).
    # Alternatively set a specific large limit (e.g., max_size=50*1024*1024 for 50MB).
    async with websockets.serve(handler, "0.0.0.0", 6789, max_size=None):
        print("Server started at ws://0.0.0.0:6789")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())
