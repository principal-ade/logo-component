import type { Meta, StoryObj } from "@storybook/react";
import React, { useState } from "react";
import { FileCityLogoAnimated } from "../FileCityLogoAnimated";
import { iceTangerineDarkTheme } from "@principal-ade/industry-theme";

const defaultTheme = iceTangerineDarkTheme;

const meta = {
  title: "Components/FileCityLogoAnimated",
  component: FileCityLogoAnimated,
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "brand",
      values: [
        { name: "brand", value: "#081a33" },
        { name: "light", value: "#ffffff" },
      ],
    },
  },
  tags: ["autodocs"],
} satisfies Meta<typeof FileCityLogoAnimated>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The heatmap reveal: batches of 5–10 cells get sampled each tick (with a
 *  border flagging the active batch) until the summed weights resolve into
 *  the P. Plays once and holds. */
export const Default: Story = {
  args: {
    theme: defaultTheme,
    mark: "P",
    width: 220,
    height: 220,
  },
};

/** A replay button so you can watch the build-up repeatedly. */
export const Replay: Story = {
  render: () => {
    const [key, setKey] = useState(0);
    return (
      <div style={{ textAlign: "center" }}>
        <FileCityLogoAnimated
          theme={defaultTheme}
          mark="P"
          width={240}
          height={240}
          playKey={key}
        />
        <button
          onClick={() => setKey((k) => k + 1)}
          style={{
            marginTop: 16,
            padding: "8px 18px",
            borderRadius: 6,
            border: `1px solid ${defaultTheme.colors.primary}`,
            background: defaultTheme.colors.backgroundSecondary,
            color: defaultTheme.colors.text,
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Replay
        </button>
      </div>
    );
  },
};

/** Connector lines that thread each group's cells as they reveal, then
 *  fade out during the pause — vs. the plain reveal. */
export const Connectors: Story = {
  render: () => {
    const [key, setKey] = useState(0);
    return (
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "flex", gap: 32, justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <FileCityLogoAnimated
              theme={defaultTheme}
              mark="P"
              width={200}
              height={200}
              connectors
              playKey={key}
            />
            <div style={{ color: "#888", fontSize: 12, marginTop: 4 }}>connectors</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <FileCityLogoAnimated
              theme={defaultTheme}
              mark="P"
              width={200}
              height={200}
              connectors={false}
              playKey={key}
            />
            <div style={{ color: "#888", fontSize: 12, marginTop: 4 }}>no connectors</div>
          </div>
        </div>
        <button
          onClick={() => setKey((k) => k + 1)}
          style={{
            marginTop: 16,
            padding: "8px 18px",
            borderRadius: 6,
            border: `1px solid ${defaultTheme.colors.primary}`,
            background: defaultTheme.colors.backgroundSecondary,
            color: defaultTheme.colors.text,
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Replay both
        </button>
      </div>
    );
  },
};

/** Trail (connector) color comparison — the same build, with the connector
 *  bound to each candidate theme color so you can pick one. */
export const TrailColors: Story = {
  render: () => {
    const [key, setKey] = useState(0);
    const options = [
      { label: "accent", color: defaultTheme.colors.accent },
      { label: "highlight", color: defaultTheme.colors.highlight },
      { label: "primary", color: defaultTheme.colors.primary },
      { label: "info", color: defaultTheme.colors.info },
    ];
    return (
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
          {options.map((o) => (
            <div key={o.label} style={{ textAlign: "center" }}>
              <FileCityLogoAnimated
                theme={defaultTheme}
                mark="P"
                width={180}
                height={180}
                connectors
                connectorColor={o.color}
                playKey={key}
              />
              <div style={{ color: "#aaa", fontSize: 12, marginTop: 4 }}>
                {o.label}
                <span style={{ color: "#666" }}> · {o.color}</span>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => setKey((k) => k + 1)}
          style={{
            marginTop: 16,
            padding: "8px 18px",
            borderRadius: 6,
            border: `1px solid ${defaultTheme.colors.primary}`,
            background: defaultTheme.colors.backgroundSecondary,
            color: defaultTheme.colors.text,
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Replay all
        </button>
      </div>
    );
  },
};

/** Each mark, animated. */
export const Marks: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
      {(["P", "AI", "PAI", "lockup"] as const).map((m) => (
        <div key={m} style={{ textAlign: "center" }}>
          <FileCityLogoAnimated theme={defaultTheme} mark={m} width={160} height={160} />
          <div style={{ color: "#888", fontSize: 12, marginTop: 4 }}>mark="{m}"</div>
        </div>
      ))}
    </div>
  ),
};

/** Timing knobs — faster/slower ticks and bigger/smaller batches. */
export const Pacing: Story = {
  render: () => {
    const [key, setKey] = useState(0);
    const Cell = ({
      label,
      cellMs,
      pauseMs,
      batchMin,
      batchMax,
    }: {
      label: string;
      cellMs: number;
      pauseMs: number;
      batchMin: number;
      batchMax: number;
    }) => (
      <div style={{ textAlign: "center" }}>
        <FileCityLogoAnimated
          theme={defaultTheme}
          mark="P"
          width={160}
          height={160}
          cellMs={cellMs}
          pauseMs={pauseMs}
          batchMin={batchMin}
          batchMax={batchMax}
          playKey={key}
        />
        <div style={{ color: "#888", fontSize: 12, marginTop: 4 }}>{label}</div>
      </div>
    );
    return (
      <div style={{ textAlign: "center" }}>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
          <Cell label="long pauses" cellMs={185} pauseMs={1150} batchMin={2} batchMax={4} />
          <Cell label="default (185ms / 900ms)" cellMs={185} pauseMs={900} batchMin={3} batchMax={6} />
          <Cell label="brisk" cellMs={80} pauseMs={420} batchMin={4} batchMax={7} />
        </div>
        <button
          onClick={() => setKey((k) => k + 1)}
          style={{
            marginTop: 16,
            padding: "8px 18px",
            borderRadius: 6,
            border: `1px solid ${defaultTheme.colors.primary}`,
            background: defaultTheme.colors.backgroundSecondary,
            color: defaultTheme.colors.text,
            cursor: "pointer",
            fontSize: 13,
          }}
        >
          Replay all
        </button>
      </div>
    );
  },
};

const replayButton: React.CSSProperties = {
  marginTop: 20,
  padding: "8px 18px",
  borderRadius: 6,
  border: `1px solid ${defaultTheme.colors.primary}`,
  background: defaultTheme.colors.backgroundSecondary,
  color: defaultTheme.colors.text,
  cursor: "pointer",
  fontSize: 13,
};

const FaceDemo: React.FC<{
  modes: Array<{ face: "none" | "watch" | "wake"; label: string; fast?: boolean }>;
}> = ({ modes }) => {
  const [key, setKey] = useState(0);
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ display: "flex", gap: 36, justifyContent: "center" }}>
        {modes.map(({ face, label, fast }) => (
          <div key={label}>
            <FileCityLogoAnimated
              theme={defaultTheme}
              mark="P"
              width={220}
              height={220}
              face={face}
              playKey={key}
              {...(fast ? { cellMs: 60, pauseMs: 260 } : {})}
            />
            <div style={{ marginTop: 10, fontSize: 12, color: defaultTheme.colors.textSecondary, fontFamily: "system-ui, sans-serif" }}>
              {label}
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => setKey((k) => k + 1)} style={replayButton}>
        Replay
      </button>
    </div>
  );
};

/**
 * Option 1 — a pair of eyes is there from the start and watches the logo
 * being built: they follow each group of files, blink between groups, and
 * when the P is complete their files slide into the P.
 */
export const FaceWatchesTheBuild: Story = {
  args: { theme: defaultTheme },
  render: () => <FaceDemo modes={[{ face: "watch", label: "watch" }]} />,
};

/**
 * Option 2 — the build plays as usual; then, in place of the sheen, the P's
 * files slide into a face that smiles, blinks and winks, and slide back. The build is
 * sped up here so the ending comes round quickly.
 */
export const LogoWakesUp: Story = {
  args: { theme: defaultTheme },
  render: () => <FaceDemo modes={[{ face: "wake", label: "wake (fast build)", fast: true }]} />,
};

type FaceChoice = "none" | "watch" | "wake" | "all";

const FACE_CHOICES: Array<{ value: FaceChoice; label: string }> = [
  { value: "none", label: "Original" },
  { value: "watch", label: "1 · Watch" },
  { value: "wake", label: "2 · Wake" },
  { value: "all", label: "All three" },
];

const FaceSwitcher: React.FC = () => {
  const [choice, setChoice] = useState<FaceChoice>("watch");
  const [fast, setFast] = useState(false);
  const [key, setKey] = useState(0);
  const shown = FACE_CHOICES.filter((c) => c.value !== "all" && (choice === "all" || c.value === choice));
  const pill = (active: boolean): React.CSSProperties => ({
    padding: "7px 14px",
    border: "none",
    borderRadius: 6,
    background: active ? defaultTheme.colors.primary : "transparent",
    color: active ? "#ffffff" : defaultTheme.colors.textSecondary,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    fontFamily: "system-ui, sans-serif",
  });
  return (
    <div style={{ textAlign: "center" }}>
      <div
        role="tablist"
        style={{
          display: "inline-flex",
          gap: 2,
          padding: 3,
          marginBottom: 24,
          borderRadius: 8,
          background: defaultTheme.colors.backgroundSecondary,
          border: `1px solid ${defaultTheme.colors.border}`,
        }}
      >
        {FACE_CHOICES.map((c) => (
          <button
            key={c.value}
            role="tab"
            aria-selected={choice === c.value}
            style={pill(choice === c.value)}
            onClick={() => {
              setChoice(c.value);
              setKey((k) => k + 1);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 36, justifyContent: "center", minHeight: 250 }}>
        {shown.map((c) => (
          <div key={c.value}>
            <FileCityLogoAnimated
              theme={defaultTheme}
              mark="P"
              width={220}
              height={220}
              face={c.value as "none" | "watch" | "wake"}
              playKey={`${key}-${fast}`}
              {...(fast ? { cellMs: 60, pauseMs: 260 } : {})}
            />
            {choice === "all" ? (
              <div
                style={{
                  marginTop: 10,
                  fontSize: 12,
                  color: defaultTheme.colors.textSecondary,
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                {c.label}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 16, justifyContent: "center", alignItems: "center" }}>
        <button onClick={() => setKey((k) => k + 1)} style={replayButton}>
          Replay
        </button>
        <label
          style={{
            marginTop: 20,
            fontSize: 13,
            color: defaultTheme.colors.textSecondary,
            fontFamily: "system-ui, sans-serif",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={fast}
            onChange={(e) => setFast(e.target.checked)}
            style={{ marginRight: 6 }}
          />
          Fast build
        </label>
      </div>
    </div>
  );
};

/**
 * Switch between the original and the two face options, one at a time (or
 * all three side by side). Switching replays the animation.
 */
export const FaceOptions: Story = {
  args: { theme: defaultTheme },
  render: () => <FaceSwitcher />,
};

/**
 * The face modes on the compact edge-to-edge mark (`margin={0}`, a 5×5 grid)
 * at nav-bar size — the way the dev-feed home page uses the logo.
 */
export const FaceAtNavSize: Story = {
  args: { theme: defaultTheme },
  render: () => {
    const Demo = () => {
      const [key, setKey] = useState(0);
      return (
        <div style={{ textAlign: "center" }}>
          <div style={{ display: "flex", gap: 40, justifyContent: "center", alignItems: "flex-end" }}>
            {(["watch", "wake"] as const).flatMap((face) =>
              [36, 96].map((size) => (
                <div key={`${face}-${size}`}>
                  <FileCityLogoAnimated
                    width={size}
                    height={size}
                    mark="P"
                    margin={0}
                    primary="#2dd4bf"
                    color="#8b9bb4"
                    background="#0b1424"
                    face={face}
                    cellMs={60}
                    pauseMs={260}
                    playKey={key}
                  />
                  <div style={{ marginTop: 10, fontSize: 12, color: defaultTheme.colors.textSecondary, fontFamily: "system-ui, sans-serif" }}>
                    {face} · {size}px
                  </div>
                </div>
              )),
            )}
          </div>
          <button onClick={() => setKey((k) => k + 1)} style={replayButton}>
            Replay
          </button>
        </div>
      );
    };
    return <Demo />;
  },
};
