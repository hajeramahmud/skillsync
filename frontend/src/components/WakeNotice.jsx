import { useEffect, useState } from "react";
import axios from "axios";
import { colors, shadow } from "../theme";

const SLOW_AFTER_MS = 4000;

// The free backend host sleeps when idle, so the first request can take 20+ seconds.
// Interceptors are registered on import so they also catch requests made on first render.
const slowRequests = new Set();
let notify = () => {};

axios.interceptors.request.use((config) => {
  config.slowTimer = setTimeout(() => {
    slowRequests.add(config.slowTimer);
    notify(true);
  }, SLOW_AFTER_MS);
  return config;
});

const settle = (config) => {
  if (!config) return;
  clearTimeout(config.slowTimer);
  slowRequests.delete(config.slowTimer);
  notify(slowRequests.size > 0);
};

axios.interceptors.response.use(
  (response) => {
    settle(response.config);
    return response;
  },
  (error) => {
    settle(error.config);
    return Promise.reject(error);
  }
);

function WakeNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    notify = setVisible;
    return () => {
      notify = () => {};
    };
  }, []);

  return (
    <div role="status" style={styles.wrap}>
      {visible && (
        <p style={styles.notice}>
          The server is waking up. The first load can take up to a minute.
        </p>
      )}
    </div>
  );
}

const styles = {
  wrap: {
    position: "fixed",
    bottom: "20px",
    left: "16px",
    right: "16px",
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
    zIndex: 1000,
  },
  notice: {
    background: colors.surface,
    color: colors.text,
    border: `1px solid ${colors.warning}`,
    borderRadius: "8px",
    padding: "10px 16px",
    fontSize: "14px",
    boxShadow: shadow.card,
  },
};

export default WakeNotice;
