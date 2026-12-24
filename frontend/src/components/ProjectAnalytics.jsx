import { useEffect, useState } from "react";
import axios from "axios";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartColors, colors, shadow } from "../theme";
import Spinner from "./Spinner";

const formatWeek = (isoDate) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

const shorten = (name) => (name.length > 14 ? `${name.slice(0, 13)}…` : name);

const axisProps = {
  tick: { fill: colors.textMuted, fontSize: 12 },
  axisLine: { stroke: colors.border },
  tickLine: false,
};

const tooltipProps = {
  cursor: { fill: colors.surfaceHover },
  contentStyle: {
    background: colors.surfaceAlt,
    border: `1px solid ${colors.border}`,
    borderRadius: "8px",
    fontSize: "13px",
  },
  labelStyle: { color: colors.textMuted },
  itemStyle: { color: colors.text },
};

function StatTile({ label, value, note, children }) {
  return (
    <div style={styles.tile}>
      <span style={styles.tileLabel}>{label}</span>
      <span style={styles.tileValue}>{value}</span>
      {children}
      <span style={styles.tileNote}>{note}</span>
    </div>
  );
}

// `version` changes whenever the task board changes, which triggers a refetch
function ProjectAnalytics({ projectId, version }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    axios
      .get(`/api/projects/${projectId}/analytics`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => {
        if (!current) return;
        setData(res.data);
        setFailed(false);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [projectId, version]);

  if (failed) return <p style={styles.message}>Could not load project analytics.</p>;
  if (!data) return <Spinner label="Loading analytics..." />;

  const { summary, velocity, contributions, unattributedCompleted } = data;

  if (summary.total === 0) {
    return (
      <section style={styles.section}>
        <h3 style={styles.heading}>Project Analytics</h3>
        <p style={styles.message}>Add a task to the board to start tracking progress.</p>
      </section>
    );
  }

  const weekly = velocity.weekly.map((w) => ({ ...w, label: formatWeek(w.weekStart) }));

  return (
    <section style={styles.section}>
      <h3 style={styles.heading}>Project Analytics</h3>

      <div style={styles.tiles}>
        <StatTile
          label="Completion rate"
          value={`${summary.completionRate}%`}
          note={`${summary.done} of ${summary.total} tasks done`}
        >
          <div style={styles.meter}>
            <div style={{ ...styles.meterFill, width: `${summary.completionRate}%` }} />
          </div>
        </StatTile>
        <StatTile
          label="Task velocity"
          value={velocity.averagePerWeek}
          note={`tasks done per week, ${
            velocity.weeksCounted === 1 ? "this week" : `last ${velocity.weeksCounted} weeks`
          }`}
        />
        <StatTile
          label="Open tasks"
          value={summary.todo + summary.inProgress}
          note={`${summary.inProgress} in progress, ${summary.todo} to do`}
        />
      </div>

      <div style={styles.charts}>
        <div style={styles.card}>
          <h4 style={styles.cardTitle}>Tasks completed per week</h4>
          <p style={styles.cardNote}>By week starting Monday (UTC)</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weekly} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
              <CartesianGrid vertical={false} stroke={colors.border} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} axisLine={false} />
              <Tooltip {...tooltipProps} labelFormatter={(label) => `Week of ${label}`} />
              <Bar
                dataKey="completed"
                name="Completed"
                fill={chartColors.completed}
                maxBarSize={24}
                isAnimationActive={false}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={styles.card}>
          <h4 style={styles.cardTitle}>Contribution per member</h4>
          <p style={styles.cardNote}>Tasks completed and tasks created</p>
          <ResponsiveContainer width="100%" height={Math.max(240, contributions.length * 52 + 70)}>
            <BarChart
              data={contributions}
              layout="vertical"
              barGap={2}
              margin={{ top: 8, right: 28, bottom: 0, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke={colors.border} />
              <XAxis type="number" allowDecimals={false} {...axisProps} axisLine={false} />
              {/* Keyed by id so that members who share a name stay separate */}
              <YAxis
                type="category"
                dataKey="userId"
                width={104}
                tickFormatter={(id) => shorten(contributions.find((c) => c.userId === id)?.name || "")}
                {...axisProps}
              />
              <Tooltip
                {...tooltipProps}
                labelFormatter={(id) => contributions.find((c) => c.userId === id)?.name}
              />
              <Legend
                itemSorter={null}
                formatter={(name) => <span style={styles.legendText}>{name}</span>}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                fill={chartColors.completed}
                maxBarSize={14}
                isAnimationActive={false}
                radius={[0, 4, 4, 0]}
              >
                <LabelList dataKey="completed" position="right" fill={colors.textMuted} fontSize={12} />
              </Bar>
              <Bar
                dataKey="created"
                name="Created"
                fill={chartColors.created}
                maxBarSize={14}
                isAnimationActive={false}
                radius={[0, 4, 4, 0]}
              >
                <LabelList dataKey="created" position="right" fill={colors.textMuted} fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <details style={styles.details}>
        <summary style={styles.detailsSummary}>View as tables</summary>
        <div style={styles.tables}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Member</th>
                <th style={styles.thNum}>Completed</th>
                <th style={styles.thNum}>Created</th>
                <th style={styles.thNum}>Share of done</th>
              </tr>
            </thead>
            <tbody>
              {contributions.map((c) => (
                <tr key={c.userId}>
                  <td style={styles.td}>
                    {c.name}
                    {c.role === "owner" && " (owner)"}
                  </td>
                  <td style={styles.tdNum}>{c.completed}</td>
                  <td style={styles.tdNum}>{c.created}</td>
                  <td style={styles.tdNum}>{c.share}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Week of</th>
                <th style={styles.thNum}>Completed</th>
              </tr>
            </thead>
            <tbody>
              {weekly.map((w) => (
                <tr key={w.weekStart}>
                  <td style={styles.td}>{w.label}</td>
                  <td style={styles.tdNum}>{w.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {unattributedCompleted > 0 && (
        <p style={styles.footnote}>
          {unattributedCompleted} task{unattributedCompleted === 1 ? " was" : "s were"} completed
          before SkillSync recorded who finished each task, so{" "}
          {unattributedCompleted === 1 ? "it is" : "they are"} not credited to a member.
        </p>
      )}
    </section>
  );
}

const card = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: "10px",
  boxShadow: shadow.card,
};

const cell = { padding: "8px 10px", borderBottom: `1px solid ${colors.border}`, fontSize: "13px" };
const numeric = { textAlign: "right", fontVariantNumeric: "tabular-nums" };

const styles = {
  section: { marginTop: "40px" },
  heading: { margin: "0 0 16px", color: colors.text },
  message: { color: colors.textMuted, fontSize: "14px" },
  tiles: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    marginBottom: "16px",
  },
  tile: { ...card, padding: "18px 20px", display: "flex", flexDirection: "column", gap: "6px" },
  tileLabel: { color: colors.textMuted, fontSize: "13px" },
  tileValue: { color: colors.text, fontSize: "30px", fontWeight: "600" },
  tileNote: { color: colors.textMuted, fontSize: "12px" },
  meter: { height: "6px", borderRadius: "999px", background: colors.accentMuted },
  meterFill: { height: "6px", borderRadius: "999px", background: chartColors.completed },
  charts: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
    gap: "16px",
  },
  card: { ...card, padding: "20px", minWidth: 0 },
  cardTitle: { margin: "0 0 4px", color: colors.text, fontSize: "15px" },
  cardNote: { margin: "0 0 12px", color: colors.textMuted, fontSize: "12px" },
  legendText: { color: colors.textMuted, fontSize: "12px" },
  details: { ...card, padding: "14px 20px", marginTop: "16px" },
  detailsSummary: { color: colors.textMuted, fontSize: "13px", cursor: "pointer" },
  tables: { display: "flex", flexWrap: "wrap", gap: "24px", marginTop: "12px" },
  table: { flex: "1 1 260px", borderCollapse: "collapse", alignSelf: "flex-start" },
  th: { ...cell, color: colors.textMuted, textAlign: "left" },
  thNum: { ...cell, ...numeric, color: colors.textMuted },
  td: { ...cell, color: colors.text },
  tdNum: { ...cell, ...numeric, color: colors.text },
  footnote: { color: colors.textMuted, fontSize: "12px", marginTop: "12px" },
};

export default ProjectAnalytics;
