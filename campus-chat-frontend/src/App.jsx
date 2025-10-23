//  A simple React chat application using WebSockets
//  Users can join with a username, send messages, and see messages from others in real-time.
//  The app assigns a random color to each user for message differentiation.
//  Note: Ensure a WebSocket server is running at the specified address before using this app.
// replace env example with .env file
// Replace "ws://10.0.*.*:6789" with your server's address in env file.
// use npm run dev to run frontend in every friends laptop.
// add access via http://localhost:5173
//////// if you want only one to run frontend use npm run build then npx serve dist
//////// then you can access it via network address like http://10.0.*.*:5000
// Don't share your local ip address publicly or evils.

// Run server then client_async to run this app. ensure to use correct ip address in App.jsx
// src/App.jsx
import React, { useEffect, useState, useRef } from "react";

const ChatApp = () => {
  const [messages, setMessages] = useState([]); // messages array
  const [input, setInput] = useState("");
  const [username, setUsername] = useState("");
  const [connected, setConnected] = useState(false);
  const [ws, setWs] = useState(null);
  const scrollRef = useRef(null);
  const [userColor, setUserColor] = useState("#cccccc");

  // modal state for viewing files in-page
  const [viewFile, setViewFile] = useState(null); // { data, filename, mime }

  const USER_COLORS = ["#fb1803ff", "#4800ffff", "#00ff04ff", "#e5ff00ff", "#e600ffff"];
  const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:6789";

  const makeId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,9);

  const fileToDataURL = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("File read error"));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  };

  const handleConnect = () => {
    if (!username) return alert("Enter a username");
    if (ws && ws.readyState === WebSocket.OPEN) return;
    const socket = new WebSocket(WS_URL);
    setWs(socket);

    socket.onopen = () => {
      socket.send(username); // first message = username
      setConnected(true);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.id) {
          setMessages((prev) => {
            const idx = prev.findIndex((m) => m.id === data.id);
            if (idx !== -1) {
              const newArr = [...prev];
              newArr[idx] = {
                ...newArr[idx],
                ...data,
                confirmed: true,
                local: false,
              };
              if (data.username === username && data.color) {
                setUserColor(data.color);
              }
              return newArr;
            }
            // append if not found locally
            return [...prev, { ...data, confirmed: true }];
          });
        } else {
          // server-sent message without id
          setMessages((prev) => [...prev, data]);
          if (data.username === username && data.color && userColor === "#cccccc") {
            setUserColor(data.color);
          }
        }
      } catch (err) {
        console.error("Invalid message received:", event.data, err);
      }
    };

    socket.onclose = () => {
      setConnected(false);
      setWs(null);
    };

    socket.onerror = (err) => {
      console.error("WebSocket error:", err);
    };
  };

  // send text message with id + local echo
  const sendMessage = () => {
    if (!input || !ws || ws.readyState !== WebSocket.OPEN) return;
    const id = makeId();
    const payload = {
      id,
      type: "text",
      username,
      message: input,
      timestamp: Date.now()
    };
    ws.send(JSON.stringify(payload));
    setMessages((prev) => [...prev, { ...payload, local: true, confirmed: false }]);
    setInput("");
  };

  // send file with id + local echo
  const handleFileSelected = async (file) => {
    if (!file) return;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return alert("Connect first before sending files.");
    }

    try {
      const maxBytes = 50 * 1024 * 1024; // 50MB example
      if (file.size > maxBytes && !confirm("File is larger than 50MB — still upload?")) return;

      const dataUrl = await fileToDataURL(file);
      const id = makeId();
      const payload = {
        id,
        type: "file",
        username,
        filename: file.name,
        mime: file.type,
        size: file.size,
        data: dataUrl,
        timestamp: Date.now()
      };
      ws.send(JSON.stringify(payload));
      setMessages((prev) => [...prev, { ...payload, local: true, confirmed: false }]);
    } catch (err) {
      console.error("File send failed:", err);
      alert("Failed to read/send file.");
    }
  };

  useEffect(() => {
    if (!ws) return;
    const handleUnload = () => {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      if (ws && ws.readyState === WebSocket.OPEN) ws.close();
    };
  }, [ws]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  // helpers for preview decisions
  const isImage = (mime) => mime && mime.startsWith("image/");
  const isPDF = (mime) => mime === "application/pdf";
  const isText = (mime) => mime && mime.startsWith("text/");

  // open file in new browser tab (useful fallback)
  const openInNewTab = (dataUrl, filename) => {
    try {
      const w = window.open();
      if (!w) {
        alert("Popup blocked — allow popups for this site to open files in a new tab.");
        return;
      }
      w.document.title = filename || "file";
      const isImg = dataUrl.startsWith("data:image/");
      const isPdf = dataUrl.startsWith("data:application/pdf");
      if (isImg || isPdf) {
        // embed directly
        w.document.body.style.margin = "0";
        if (isImg) {
          const img = w.document.createElement("img");
          img.src = dataUrl;
          img.style.maxWidth = "100%";
          img.style.height = "auto";
          w.document.body.appendChild(img);
        } else {
          const embed = w.document.createElement("embed");
          embed.src = dataUrl;
          embed.type = "application/pdf";
          embed.style.width = "100%";
          embed.style.height = "100vh";
          w.document.body.appendChild(embed);
        }
      } else {
        // for others, place a link and try to navigate
        const a = w.document.createElement("a");
        a.href = dataUrl;
        a.innerText = "Open / Download file";
        a.download = filename || "";
        w.document.body.appendChild(a);
        a.click();
      }
    } catch (err) {
      console.error("openInNewTab error", err);
      window.open(dataUrl, "_blank");
    }
  };

  if (!connected) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", flexDirection: "column", background: "#fdff70ff" }}>
        <h2>Enter your username</h2>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleConnect()}
          style={{ background: "#ff0d00ff", color: "#fef608ff", padding: "0.5rem", marginBottom: "10px", borderRadius: "5px", textAlign: "center", fontSize: "2rem" }}
        />
        <button onClick={handleConnect} style={{ padding: "0.5rem 1rem", background: "#0d8d1aff", color: "#fff", border: "none", borderRadius: "50px", cursor: "pointer", fontSize: "2rem" }}>Join Chat</button>
        <div style={{ marginTop: "12px", fontSize: "0.9rem", color: "#333" }}>Connecting to: <code>{WS_URL}</code></div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "sans-serif", display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", background: "yellow" }}>
      <div style={{ width: "50%", padding: "1rem", border: "2px solid blue", borderRadius: "10px", background: "green", display: "flex", flexDirection: "column", height: "90vh" }}>
        <h2 style={{ textAlign: "center", color: "yellow" }}>Campus Group Chat</h2>

        <div style={{ display: "flex", alignItems: "center", padding: "10px", backgroundColor: userColor, color: "green", borderTopLeftRadius: "10px", borderTopRightRadius: "10px" }}>
          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "green", marginRight: "10px" }}></div>
          <strong style={{ fontSize: "1.1rem" }}>{username}</strong>
          <button onClick={() => { if (ws?.readyState === WebSocket.OPEN) ws.close(); setConnected(false); setMessages([]); setUsername(""); setWs(null); }} style={{ padding: "0.5rem 1rem", marginLeft: "200px", background: "#da0f0fff", color: "#fff", border: "none", borderRadius: "5px", cursor: "pointer" }}>Leave Chat</button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "10px" }}>
          {messages.map((msg, idx) => {
            if (msg.system) {
              return (<div key={idx} style={{ textAlign: "center", color: "#555", fontStyle: "italic", margin: "5px 0" }}>{msg.message}</div>);
            }

            const isMe = msg.username === username;
            const bubbleBackground = msg.confirmed ? (msg.color || "#cccccc") : "#ffffff"; // white while unconfirmed
            const textColor = "#000";

            // File message
            if (msg.type === "file") {
              return (
                <div key={msg.id || idx} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", margin: "5px 0" }}>
                  <div style={{ background: bubbleBackground, color: textColor, padding: "8px 12px", borderRadius: "12px", maxWidth: "70%", wordBreak: "break-word" }}>
                    {!isMe && <strong>{msg.username}: </strong>}
                    <div style={{ marginBottom: "6px", fontSize: "0.9rem" }}>
                      {msg.filename} {msg.confirmed ? `(${Math.round((msg.size||0)/1024)} KB)` : "(sending...)"}
                    </div>

                    {/* Inline tiny preview if image or PDF */}
                    <div style={{ marginBottom: "6px" }}>
                      {isImage(msg.mime) ? (
                        <img src={msg.data} alt={msg.filename} style={{ maxWidth: "220px", borderRadius: "6px", display: "block", marginBottom: "6px" }} />
                      ) : isPDF(msg.mime) ? (
                        <div style={{ border: "1px solid #ddd", borderRadius: "6px", overflow: "hidden" }}>
                          <embed src={msg.data} type="application/pdf" style={{ width: "100%", height: "200px" }} />
                        </div>
                      ) : isText(msg.mime) ? (
                        // try to show a short snippet for text files by decoding the dataURL
                        <TextSnippet dataUrl={msg.data} maxChars={300} />
                      ) : (
                        <div style={{ fontSize: "0.9rem", color: "#222" }}>File ready</div>
                      )}
                    </div>

                    {/* Actions: View (open inline modal), Download (existing), and also open in new tab */}
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <button onClick={() => setViewFile({ data: msg.data, filename: msg.filename, mime: msg.mime })} style={{ padding: "0.3rem 0.6rem", borderRadius: "6px", border: "none", cursor: "pointer", background: "#0b84ff", color: "#fff" }}>
                        View
                      </button>

                      {/* Keep original download link as-is */}
                      <a href={msg.data} download={msg.filename} style={{ padding: "0.3rem 0.6rem", borderRadius: "6px", background: "#eee", color: "#000", textDecoration: "none", display: "inline-block" }}>
                        Download
                      </a>

                      {/* optional open in new tab fallback */}
                      <button onClick={() => openInNewTab(msg.data, msg.filename)} style={{ padding: "0.3rem 0.6rem", borderRadius: "6px", border: "none", cursor: "pointer", background: "#6b6b6b", color: "#fff" }}>
                        Open in new tab
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            // Text message rendering
            return (
              <div key={msg.id || idx} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", margin: "5px 0" }}>
                <div style={{ background: bubbleBackground, color: textColor, padding: "8px 12px", borderRadius: "12px", maxWidth: "70%", wordBreak: "break-word" }}>
                  {!isMe && <strong>{msg.username}: </strong>}{msg.message}
                </div>
              </div>
            );
          })}
          <div ref={scrollRef}></div>
        </div>

        <div style={{ marginTop: "10px", display: "flex", gap: "8px", alignItems: "center" }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMessage()} style={{ flex: 1, padding: "0.5rem", borderRadius: "5px", border: "1px solid #ccc" }} placeholder="Type your message and press Enter" />
          <button onClick={sendMessage} style={{ padding: "0.5rem 1rem", background: "blue", color: "#fff", border: "none", borderRadius: "5px", cursor: "pointer" }}>Send</button>

          <label style={{ padding: "0.5rem 1rem", background: "#444", color: "#fff", borderRadius: "5px", cursor: "pointer" }}>
            📎
            <input type="file" style={{ display: "none" }} onChange={(e) => handleFileSelected(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      {/* File view modal (in-page) */}
      {viewFile && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 9999
        }} onClick={() => setViewFile(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "85%", maxWidth: "1000px", maxHeight: "90vh", background: "#fff", borderRadius: "8px", padding: "12px", overflow: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <strong>{viewFile.filename}</strong>
              <div style={{ display: "flex", gap: "8px" }}>
                <a href={viewFile.data} download={viewFile.filename} style={{ padding: "0.3rem 0.6rem", borderRadius: "6px", background: "#eee", color: "#000", textDecoration: "none" }}>
                  Download
                </a>
                <button onClick={() => setViewFile(null)} style={{ padding: "0.3rem 0.6rem", borderRadius: "6px", border: "none", cursor: "pointer", background: "#da0f0fff", color: "#fff" }}>
                  Close
                </button>
              </div>
            </div>

            <div style={{ borderTop: "1px solid #ddd", paddingTop: "12px" }}>
              {isImage(viewFile.mime) ? (
                <img src={viewFile.data} alt={viewFile.filename} style={{ width: "100%", height: "auto", borderRadius: "6px" }} />
              ) : isPDF(viewFile.mime) ? (
                <iframe src={viewFile.data} title={viewFile.filename} style={{ width: "100%", height: "80vh", border: "none" }} />
              ) : isText(viewFile.mime) ? (
                <iframe src={viewFile.data} title={viewFile.filename} style={{ width: "100%", height: "80vh", border: "none" }} />
              ) : (
                // fallback: try iframe, if not supported user can download
                <iframe src={viewFile.data} title={viewFile.filename} style={{ width: "100%", height: "80vh", border: "none" }} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// small component to show snippet of text file from dataURL (decodes base64 if needed)
const TextSnippet = ({ dataUrl, maxChars = 300 }) => {
  const [snippet, setSnippet] = useState("Preview not available");
  useEffect(() => {
    if (!dataUrl) return;
    try {
      // data:[<mediatype>][;base64],<data>
      const parts = dataUrl.split(",");
      if (parts.length < 2) {
        setSnippet("Preview not available");
        return;
      }
      const meta = parts[0];
      const body = parts.slice(1).join(",");
      if (meta.includes(";base64")) {
        // base64 decode
        const decoded = atob(body);
        setSnippet(decoded.slice(0, maxChars) + (decoded.length > maxChars ? "..." : ""));
      } else {
        // URI-decoded text
        const decoded = decodeURIComponent(body);
        setSnippet(decoded.slice(0, maxChars) + (decoded.length > maxChars ? "..." : ""));
      }
    } catch (err) {
      setSnippet("Preview not available");
    }
  }, [dataUrl, maxChars]);

  return (
    <pre style={{ maxHeight: "140px", overflow: "auto", background: "#fafafa", padding: "8px", borderRadius: "6px", fontSize: "0.9rem", whiteSpace: "pre-wrap" }}>
      {snippet}
    </pre>
  );
};

export default ChatApp;
