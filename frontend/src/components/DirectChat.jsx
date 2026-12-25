
import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import socket from "../socket/socket";

function DirectChat() {
  const { userId } = useParams();
  const [messages, setMessages] = useState([]);
  const [profile, setProfile] = useState(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("Connecting...");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      setStatus("Please log in");
      setLoading(false);
      return;
    }

    let active = true;

    const loadChat = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };

        const [profileRes, messagesRes] = await Promise.all([
          axios.get(`/api/users/${userId}`, { headers }),
          axios.get(`/api/chat/direct/${userId}`, { headers }),
        ]);

        if (!active) return;

        setProfile(profileRes.data);

        const data = messagesRes.data;
        setMessages(
          Array.isArray(data) ? data : data.messages || []
        );
      } catch (error) {
        console.error("Chat loading error:", error);
        if (active) setStatus("Could not load chat");
      } finally {
        if (active) setLoading(false);
      }
    };

    const handleConnect = () => setStatus("Connected");
    const handleDisconnect = () => setStatus("Disconnected");
    const handleConnectError = (error) => {
      console.error("Socket error:", error.message);
      setStatus("Connection error");
    };

    const handleNewMessage = (message) => {
      if (!active) return;

      setMessages((prev) => {
        if (prev.some((item) => item._id === message._id)) return prev;
        return [...prev, message];
      });
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("new-direct-message", handleNewMessage);

    if (!socket.connected) socket.connect();
    else setStatus("Connected");

    loadChat();

    return () => {
      active = false;
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("new-direct-message", handleNewMessage);
    };
  }, [userId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();

    const messageText = text.trim();

    if (!messageText || !socket.connected) return;

    socket.emit("send-direct-message", {
      receiverId: userId,
      text: messageText,
    });

    setText("");
  };

  const currentUserId = (() => {
    try {
      return JSON.parse(atob(token.split(".")[1])).id;
    } catch {
      return null;
    }
  })();

  if (loading) return <p style={styles.info}>Loading chat...</p>;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>
            {profile?.name || "Direct Message"}
          </h2>
          <span style={styles.status}>{status}</span>
        </div>
      </div>

      <div style={styles.messages}>
        {messages.length === 0 && (
          <p style={styles.info}>No messages yet. Start the conversation!</p>
        )}

        {messages.map((message, index) => {
          const senderId =
            message.sender?._id || message.sender;

          const isMine = String(senderId) === String(currentUserId);

          return (
            <div
              key={message._id || index}
              style={{
                ...styles.messageRow,
                justifyContent: isMine ? "flex-end" : "flex-start",
              }}
            >
              <div
                style={{
                  ...styles.bubble,
                  background: isMine ? "#2563eb" : "#334155",
                }}
              >
                <p style={styles.messageText}>{message.text}</p>
                <small style={styles.time}>
                  {message.createdAt
                    ? new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </small>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} style={styles.form}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message..."
          style={styles.input}
        />

        <button
          type="submit"
          disabled={!text.trim() || status !== "Connected"}
          style={styles.button}
        >
          Send
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "750px",
    margin: "40px auto",
    padding: "20px",
    background: "#1e293b",
    borderRadius: "12px",
    color: "white",
  },
  header: {
    paddingBottom: "15px",
    borderBottom: "1px solid #475569",
  },
  title: { margin: "0 0 5px" },
  status: { fontSize: "12px", color: "#94a3b8" },
  messages: {
    height: "420px",
    overflowY: "auto",
    padding: "20px 5px",
  },
  messageRow: {
    display: "flex",
    marginBottom: "12px",
  },
  bubble: {
    maxWidth: "75%",
    padding: "10px 14px",
    borderRadius: "12px",
    overflowWrap: "anywhere",
  },
  messageText: { margin: 0, whiteSpace: "pre-wrap" },
  time: {
    display: "block",
    textAlign: "right",
    marginTop: "5px",
    color: "#dbeafe",
    fontSize: "10px",
  },
  form: { display: "flex", gap: "10px" },
  input: {
    flex: 1,
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #475569",
    background: "#0f172a",
    color: "white",
    minWidth: 0,
  },
  button: {
    padding: "10px 20px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },
  info: {
    textAlign: "center",
    color: "#94a3b8",
    padding: "20px",
  },
};

export default DirectChat;
