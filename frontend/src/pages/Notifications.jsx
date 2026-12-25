
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { colors } from "../theme";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token}`
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get("/api/notifications", { headers });
      setNotifications(res.data);
    } catch (error) {
      console.error("Notification loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const markRead = async () => {
    try {
      await axios.put("/api/notifications/read", {}, { headers });

      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true }))
      );
    } catch (error) {
      console.error("Mark read error:", error);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await axios.put("/api/notifications/read", {}, { headers });

        setNotifications((prev) =>
          prev.map((n) => ({ ...n, read: true }))
        );
      } catch (error) {
        console.error("Mark read error:", error);
      }
    }

    if (
      notification.type === "direct-message" &&
      notification.senderId?._id
    ) {
      navigate(`/messages/${notification.senderId._id}`);
    }
  };

  if (loading) {
    return <div style={styles.container}>Loading notifications...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={{ color: colors.text }}>Notifications</h2>

        {notifications.some((n) => !n.read) && (
          <button
            onClick={markRead}
            style={styles.btn}
            className="ss-btn-outline"
          >
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 && (
        <p style={styles.empty}>No notifications yet.</p>
      )}

      {notifications.map((n) => (
        <div
          key={n._id}
          onClick={() => handleNotificationClick(n)}
          style={{
            ...styles.card,
            background: n.read ? colors.surface : colors.accentMuted,
            borderColor: n.read ? colors.border : colors.accent,
            cursor: n.type === "direct-message" ? "pointer" : "default"
          }}
        >
          <p style={{ color: colors.text }}>{n.message}</p>

          {n.type === "direct-message" && (
            <p style={styles.hint}>Click to open conversation →</p>
          )}

          <p style={styles.time}>
            {new Date(n.createdAt).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "600px",
    margin: "40px auto",
    padding: "24px"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    gap: "12px"
  },
  card: {
    padding: "16px",
    borderRadius: "8px",
    marginBottom: "10px",
    border: "1px solid"
  },
  time: {
    color: colors.textFaint,
    fontSize: "12px",
    marginTop: "6px"
  },
  hint: {
    color: colors.accent,
    fontSize: "12px",
    marginTop: "8px"
  },
  empty: {
    color: colors.textMuted
  },
  btn: {
    padding: "6px 14px",
    background: "transparent",
    color: colors.text,
    border: `1px solid ${colors.border}`,
    borderRadius: "6px",
    cursor: "pointer"
  }
};

export default Notifications;
