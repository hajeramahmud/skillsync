import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { colors, shadow } from "../theme";
import Avatar from "./Avatar";

const MAX_SHOWN = 5;

function SuggestedTeammates({ projectId }) {
  const [candidates, setCandidates] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    axios
      .get(`/api/projects/${projectId}/recommendations`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => current && setCandidates(res.data.recommendations))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [projectId]);

  return (
    <section style={styles.card}>
      <h3 style={styles.title}>Suggested Teammates</h3>
      <p style={styles.note}>
        Students outside your team, ranked by how closely their skills match this project.
      </p>

      {failed && <p style={styles.message}>Could not load suggestions.</p>}
      {!failed && !candidates && <p style={styles.message}>Loading suggestions...</p>}
      {candidates?.length === 0 && (
        <p style={styles.message}>No students match this project's skills yet.</p>
      )}

      {candidates?.slice(0, MAX_SHOWN).map((c) => (
        <div key={c.userId} style={styles.row}>
          <Avatar name={c.name} size={34} />
          <div style={styles.person}>
            <Link to={`/users/${c.userId}`} style={styles.name} className="ss-link">
              {c.name}
            </Link>
            <p style={styles.skills}>Matches: {c.matchedSkills.join(", ")}</p>
          </div>
          <span style={styles.score}>{c.score}% match</span>
        </div>
      ))}
    </section>
  );
}

const styles = {
  card: {
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: "10px",
    boxShadow: shadow.card,
    padding: "20px 24px",
    marginBottom: "32px",
  },
  title: { margin: "0 0 4px", color: colors.text },
  note: { color: colors.textMuted, fontSize: "13px", marginBottom: "8px" },
  message: { color: colors.textMuted, fontSize: "14px", marginTop: "12px" },
  row: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "10px 0",
    borderTop: `1px solid ${colors.border}`,
  },
  person: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: "14px", fontWeight: "600", textDecoration: "none" },
  skills: { color: colors.textMuted, fontSize: "12px", marginTop: "2px" },
  score: {
    background: colors.accentMuted,
    color: colors.accentHover,
    borderRadius: "999px",
    padding: "4px 10px",
    fontSize: "12px",
    fontWeight: "600",
    whiteSpace: "nowrap",
  },
};

export default SuggestedTeammates;
