
import { useEffect, useState, useRef } from "react";
import axios from "axios";
import socket from "../socket/socket";

function ProjectChat({ projectId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    let active = true;

    const joinProject = () => {
      socket.emit("join-project", projectId, (response) => {
        if (!active) return;

        if (response?.success) {
          setJoined(true);
          setError("");
        } else {
          setJoined(false);
          setError(response?.message || "Unable to join project chat");
        }
      });
    };

    const handleConnect = () => {
      if (!active) return;
      setConnected(true);
      joinProject();
    };

    const handleDisconnect = () => {
      if (!active) return;
      setConnected(false);
      setJoined(false);
    };

    const handleConnectError = (err) => {
      if (!active) return;
      setConnected(false);
      setJoined(false);
      setError(err.message || "Socket connection failed");
    };

    const handleNewMessage = (message) => {
      if (!active) return;

      setMessages((prev) => {
        if (prev.some((item) => item._id === message._id)) {
          return prev;
        }
        return [...prev, message];
      });
    };

    const loadMessages = async () => {
      try {
        const response = await axios.get(
          `/api/chat/project/${projectId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (active) {
          setMessages(Array.isArray(response.data) ? response.data : []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Could not load chat messages"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (!token) {
      setError("Please log in to use project chat.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("new-project-message", handleNewMessage);

    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
    }

    loadMessages();

    return () => {
      active = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("new-project-message", handleNewMessage);

      socket.disconnect();
    };
  }, [projectId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({
      behavior: "smooth"
    });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();

    if (!text.trim() || !joined || !socket.connected) return;

    const messageText = text.trim();

    socket.emit(
      "send-project-message",
      {
        projectId,
        text: messageText
      },
      (response) => {
        if (!response?.success) {
          setError(response?.message || "Message could not be sent");
        } else {
          setError("");
        }
      }
    );

    setText("");
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h3 style={styles.heading}>Project Group Chat</h3>
          <p style={styles.subtitle}>
            Communicate with your project team in real time.
          </p>
        </div>

        <span
          style={{
            ...styles.status,
            background: connected && joined ? "#dcfce7" : "#fee2e2",
            color: connected && joined ? "#166534" : "#991b1b"
          }}
        >
          {connected && joined ? "Connected" : "Disconnected"}
        </span>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.messageArea}>
        {loading ? (
          <p style={styles.empty}>Loading messages...</p>
        ) : messages.length === 0 ? (
          <p style={styles.empty}>
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map((message) => (
            <div key={message._id} style={styles.message}>
              <strong style={styles.sender}>
                {message.sender?.name || "User"}
              </strong>

              <p style={styles.messageText}>{message.text}</p>

              <small style={styles.time}>
                {new Date(message.createdAt).toLocaleString()}
              </small>
            </div>
          ))
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} style={styles.form}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message..."
          maxLength={2000}
          disabled={!joined}
          style={styles.input}
        />

        <button
          type="submit"
          disabled={!joined || !text.trim()}
          style={{
            ...styles.button,
            opacity: !joined || !text.trim() ? 0.5 : 1
          }}
        >
          Send
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "30px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.05)"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "16px"
  },
  heading: {
    margin: 0,
    fontSize: "20px",
    color: "#111827"
  },
  subtitle: {
    margin: "5px 0 0",
    color: "#6b7280",
    fontSize: "13px"
  },
  status: {
    padding: "5px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600"
  },
  error: {
    color: "#dc2626",
    background: "#fee2e2",
    padding: "9px",
    borderRadius: "6px",
    fontSize: "13px"
  },
  messageArea: {
    height: "320px",
    overflowY: "auto",
    background: "#f9fafb",
    borderRadius: "8px",
    padding: "12px",
    marginBottom: "14px"
  },
  empty: {
    textAlign: "center",
    color: "#9ca3af",
    marginTop: "120px",
    fontSize: "14px"
  },
  message: {
    background: "#ffffff",
    padding: "10px 12px",
    borderRadius: "8px",
    marginBottom: "10px",
    border: "1px solid #e5e7eb"
  },
  sender: {
    color: "#2563eb",
    fontSize: "13px"
  },
  messageText: {
    color: "#111827",
    margin: "6px 0",
    overflowWrap: "anywhere"
  },
  time: {
    color: "#9ca3af",
    fontSize: "10px"
  },
  form: {
    display: "flex",
    gap: "8px"
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: "11px",
    border: "1px solid #d1d5db",
    borderRadius: "7px",
    outline: "none"
  },
  button: {
    padding: "10px 20px",
    background: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600"
  }
};

export default ProjectChat;
