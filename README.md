🎉 Enjoy Chatting!

🗨️ “The Wi-Fi may disconnect,
but our chats stay connected!” 💞

# 🎓💬 Campus Chat — Real-Time Group Chat over College Wi-Fi

clone in vs code or any developer tool using 
```bash
git clone https://github.com/Manikeshmk/Chat_CCN.git
```

A simple yet colorful **group chat application** built using 🐍 **Python (WebSocket server)** and ⚛️ **React (frontend)**.  
Chat with your friends instantly over your **college Wi-Fi** — no internet needed! 🌐🔥  

Run ipconfig in command prompt or powershell to know your IP address.
---

## 🚀 Features

✨ Real-time chatting using WebSockets  
👥 Multiple users connected over the same Wi-Fi  
🎨 Each user gets a **unique color**  
💬 Join / Leave notifications  
🎭 Username display for all messages  
🖥️ Works on multiple laptops within the same network  

---

## 📂 Project Structure
```bash
Chat_CCN/
├── campus_chat_frontend/ # React Frontend
│ ├── src/
│ │   ├── App.jsx
│ ├── package.json
│ └── vite.config.js
└── server/ # Python WebSocket Server
    ├── server.py
    └── client_async.py
```


---

## ⚙️ Setup Instructions

### 🧠 Requirements

- 🐍 **Python 3.8+**
- 🧱 **Node.js 16+** (with npm)
- 💻 All devices connected to **same Wi-Fi network**

---

## 🖥️ Step 1: Start the Server

Open a terminal and run:
```bash
cd server
python server.py
```
#Output
Server started at ws://0.0.0.0:6789
This means your chat server is live! 🎉

💻 Step 2: Configure the Frontend

In client/src/App.jsx, replace this line:

const socket = new WebSocket("ws://localhost:6789");


👉 with your server’s IP address:

const socket = new WebSocket("ws://10.0.45.235:6789");

🎨 Step 3: Run the Frontend (Development)

On every laptop (including yours):

cd client
npm install
npm run dev


Then open the link:
👉 http://localhost:5173

Your friends can now join the chat from their laptops using your server’s IP 🎉

🌍 Step 4: One Frontend for All (Production)

If you want only one system to host frontend for everyone:

cd client
npm run build
npx serve dist


This will host your built frontend (default at port 5000).

Now anyone on the same Wi-Fi can access the app via:

👉 http://10.0.45.234:5000

(Replace with your actual local IP address!)

⚡ Bonus — Client Async (CLI Mode)

You can also test using the command-line client:

python client_async.py


Great for quick debugging or testing server responses 🧠

🧑‍💻 How It Works

When you join → you send your username to server

Server assigns you a unique color 🎨

Your messages appear in that color on everyone’s screen

When you leave → all others see "X left the chat" 👋

🛡️ Important Notes

⚠️ Don’t share your local IP address publicly
⚠️ Ensure all devices are on the same Wi-Fi network
⚠️ Firewall might need to allow port 6789

❤️ Built With

⚛️ React + Vite (Frontend)

🐍 Python + WebSockets (Backend)

💅 Pure CSS (No Tailwind)

🎨 Love, Logic & Teamwork 💫

✨ Contributors

👨‍💻 Manikesh Kumar — Developer & Designer
🎓 IIIT Dharwad, Department of Data Science & AI


🎉 Enjoy Chatting!

🗨️ “The Wi-Fi may disconnect,
but our chats stay connected!” 💞

