import type { Meta, StoryObj } from "@storybook/react";
import React, { useEffect, useState } from "react";
import { iceTangerineDarkTheme, iceTangerineTheme } from "@principal-ade/industry-theme";
import { FileCityBotAvatar } from "../FileCityBotAvatar";
import { FileCityLogo } from "../FileCityLogo";
import {
  BOT_AVATAR_COLORS,
  botAvatarColor,
  type BotBrows,
  type BotExpression,
  type BotLook,
} from "../botAvatarLayout";

const theme = iceTangerineDarkTheme;

const BOTS = [
  { id: "bot-atlas", name: "Atlas", description: "Knows the codebase and its trails" },
  { id: "bot-relay", name: "Relay", description: "Release notes and deploy status" },
  { id: "bot-scout", name: "Scout", description: "Triage for incoming issues" },
  { id: "bot-quill", name: "Quill", description: "Drafts docs and changelogs" },
  { id: "bot-ember", name: "Ember", description: "Watches CI and flaky tests" },
  { id: "bot-nova", name: "Nova", description: "Answers product questions" },
];

const EXPRESSIONS: BotExpression[] = [
  "neutral",
  "happy",
  "wink",
  "thinking",
  "talking",
  "surprised",
  "sad",
  "sleeping",
];

const BROWS: BotBrows[] = ["none", "flat", "raised", "skeptical", "angry", "worried"];

const LOOKS: BotLook[] = ["up-left", "up", "up-right", "left", "center", "right", "down"];

const meta = {
  title: "Components/FileCityBotAvatar",
  component: FileCityBotAvatar,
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
  argTypes: {
    variant: { control: "inline-radio", options: ["face", "letter"] },
    expression: { control: "select", options: EXPRESSIONS },
    look: { control: "select", options: [undefined, ...LOOKS] },
    brows: { control: "select", options: [undefined, ...BROWS] },
    browLength: { control: { type: "range", min: 0.4, max: 1.5, step: 0.05 } },
    browRound: { control: { type: "range", min: 0, max: 1, step: 0.1 } },
    browThickness: { control: { type: "range", min: 0.15, max: 1, step: 0.05 } },
    browLift: { control: { type: "range", min: -0.3, max: 0.6, step: 0.05 } },
    browGradient: { control: { type: "range", min: -1, max: 1, step: 0.1 } },
    browTaper: { control: { type: "range", min: -1, max: 1, step: 0.1 } },
    browSlope: { control: { type: "range", min: -25, max: 25, step: 1 } },
    shape: { control: "inline-radio", options: ["squircle", "circle"] },
    primary: { control: "color" },
    cells: { control: { type: "range", min: 7, max: 11, step: 1 } },
    squareRadius: { control: { type: "range", min: 0, max: 0.5, step: 0.05 } },
    cityStrength: { control: { type: "range", min: 0, max: 1, step: 0.05 } },
    eyeTint: { control: { type: "range", min: 0, max: 1, step: 0.05 } },
    size: { control: { type: "range", min: 20, max: 240, step: 4 } },
  },
} satisfies Meta<typeof FileCityBotAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

const text = { color: theme.colors.text, fontFamily: "system-ui, sans-serif" } as const;
const caption = { ...text, fontSize: 12, opacity: 0.6 } as const;
const heading = {
  ...text,
  fontSize: 11,
  letterSpacing: "0.08em",
  opacity: 0.55,
  margin: "0 0 12px",
  fontWeight: 600,
} as const;

const Tile: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
    {children}
    <span style={caption}>{label}</span>
  </div>
);

const Row: React.FC<{ children: React.ReactNode; gap?: number }> = ({ children, gap = 20 }) => (
  <div style={{ display: "flex", gap, alignItems: "flex-end", flexWrap: "wrap" }}>{children}</div>
);

export const Playground: Story = {
  args: {
    theme,
    seed: "bot-atlas",
    variant: "face",
    expression: "happy",
    text: "A",
    animated: true,
    size: 160,
  },
};

/** The brand mark next to both avatar directions, for every Bot colour. */
export const LettersVsFaces: Story = {
  args: { theme },
  render: () => (
    <div style={{ display: "grid", gap: 28 }}>
      <div>
        <p style={heading}>THE MARK IT COMES FROM</p>
        <FileCityLogo theme={theme} mark="P" width={72} height={72} />
      </div>
      <div>
        <p style={heading}>LETTERS — ONE INITIAL</p>
        <Row>
          {BOTS.map((bot) => (
            <Tile key={bot.id} label={bot.name}>
              <FileCityBotAvatar theme={theme} seed={bot.id} variant="letter" text={bot.name[0]} size={72} />
            </Tile>
          ))}
        </Row>
      </div>
      <div>
        <p style={heading}>LETTERS — TWO INITIALS</p>
        <Row>
          {BOTS.map((bot) => (
            <Tile key={bot.id} label={bot.name}>
              <FileCityBotAvatar theme={theme} seed={bot.id} variant="letter" text={bot.name.slice(0, 2)} size={72} />
            </Tile>
          ))}
        </Row>
      </div>
      <div>
        <p style={heading}>FACES</p>
        <Row>
          {BOTS.map((bot, i) => (
            <Tile key={bot.id} label={bot.name}>
              <FileCityBotAvatar
                theme={theme}
                seed={bot.id}
                expression={EXPRESSIONS[i % 3]}
                animated
                size={72}
              />
            </Tile>
          ))}
        </Row>
      </div>
    </div>
  ),
};

/** Cycles `look` so the eyes can be seen sliding as one block each. */
const LookingAround: React.FC<{ seed: string; size: number }> = ({ seed, size }) => {
  const sequence: BotLook[] = ["center", "left", "up-left", "up", "up-right", "right", "center", "down"];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => s + 1), 900);
    return () => clearInterval(timer);
  }, []);
  return (
    <FileCityBotAvatar theme={theme} seed={seed} look={sequence[step % sequence.length]} animated size={size} />
  );
};

/** Steps through the expressions so the mouth and eyes can be seen moving between them. */
const ChangingExpression: React.FC<{ seed: string; size: number; showLabel?: boolean }> = ({
  seed,
  size,
  showLabel,
}) => {
  const sequence: BotExpression[] = ["neutral", "happy", "talking", "happy", "surprised", "sad", "thinking", "wink"];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => s + 1), 1500);
    return () => clearInterval(timer);
  }, []);
  const expression = sequence[step % sequence.length];
  const avatar = <FileCityBotAvatar theme={theme} seed={seed} expression={expression} animated size={size} />;
  return showLabel ? <Tile label={expression}>{avatar}</Tile> : avatar;
};

/** Every expression preset, animated. */
export const Expressions: Story = {
  args: { theme },
  render: () => (
    <div style={{ display: "grid", gap: 28 }}>
      <Row>
        {EXPRESSIONS.map((expression) => (
          <Tile key={expression} label={expression}>
            <FileCityBotAvatar theme={theme} seed="bot-atlas" expression={expression} animated size={88} />
          </Tile>
        ))}
      </Row>
      <div>
        <p style={heading}>EYEBROWS — ON A NEUTRAL FACE, THEN ON A SMILE</p>
        <div style={{ display: "grid", gap: 12 }}>
          {(["neutral", "happy"] as const).map((expression) => (
            <Row key={expression}>
              {BROWS.map((brows) => (
                <Tile key={brows} label={expression === "happy" ? brows : ""}>
                  <FileCityBotAvatar
                    theme={theme}
                    seed="bot-quill"
                    expression={expression}
                    brows={brows}
                    animated
                    size={88}
                  />
                </Tile>
              ))}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>BROW LENGTH (0.6 / 0.8 / 1 / 1.25) × ENDS (SQUARE / SOFT / PILL)</p>
        <div style={{ display: "grid", gap: 12 }}>
          {([0, 0.7, 1] as const).map((browRound) => (
            <Row key={browRound}>
              {(["angry", "raised", "worried"] as const).map((brows) =>
                [0.6, 0.8, 1, 1.25].map((browLength) => (
                  <Tile
                    key={`${brows}-${browLength}`}
                    label={browRound === 1 ? `${brows} ${browLength}` : ""}
                  >
                    <FileCityBotAvatar
                      theme={theme}
                      seed={brows === "angry" ? "bot-quill" : brows === "raised" ? "bot-relay" : "bot-scout"}
                      brows={brows}
                      browLength={browLength}
                      browRound={browRound}
                      size={72}
                    />
                  </Tile>
                )),
              )}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>BROW THICKNESS (0.25 / 0.42 / 0.6 / 0.8) — THEN HOW HIGH THEY SIT (LOW / DEFAULT / HIGH)</p>
        <div style={{ display: "grid", gap: 12 }}>
          {(["angry", "flat", "worried"] as const).map((brows) => (
            <Row key={brows}>
              {[0.25, 0.42, 0.6, 0.8].map((browThickness) => (
                <Tile key={browThickness} label={brows === "worried" ? `${browThickness}` : ""}>
                  <FileCityBotAvatar
                    theme={theme}
                    seed="bot-ember"
                    brows={brows}
                    browThickness={browThickness}
                    size={72}
                  />
                </Tile>
              ))}
              <span style={{ width: 16 }} />
              {[-0.1, 0, 0.3].map((browLift) => (
                <Tile key={browLift} label={brows === "worried" ? ["low", "default", "high"][[-0.1, 0, 0.3].indexOf(browLift)] : ""}>
                  <FileCityBotAvatar theme={theme} seed="bot-nova" brows={brows} browLift={browLift} size={72} />
                </Tile>
              ))}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>BROW TAPER — THICKNESS SLOPING ALONG THE BROW (-1 / -0.5 / 0 / 0.5 / 1)</p>
        <div style={{ display: "grid", gap: 12 }}>
          {(["flat", "angry", "worried"] as const).map((brows) => (
            <Row key={brows}>
              {[-1, -0.5, 0, 0.5, 1].map((browTaper) => (
                <Tile key={browTaper} label={brows === "worried" ? `${browTaper}` : ""}>
                  <FileCityBotAvatar
                    theme={theme}
                    seed="bot-atlas"
                    brows={brows}
                    browThickness={0.7}
                    browTaper={browTaper}
                    size={80}
                  />
                </Tile>
              ))}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>BROW SLOPE — TILT IN DEGREES ON A FLAT BROW (-20 / -10 / 0 / 10 / 20)</p>
        <Row>
          {[-20, -10, 0, 10, 20].map((browSlope) => (
            <Tile key={browSlope} label={`${browSlope}°`}>
              <FileCityBotAvatar theme={theme} seed="bot-scout" brows="flat" browSlope={browSlope} size={80} />
            </Tile>
          ))}
        </Row>
      </div>
      <div>
        <p style={heading}>BROW GRADIENT — REVERSED (-1) / FLAT (0) / 0.5 / 1, THIN THEN THICK</p>
        <div style={{ display: "grid", gap: 12 }}>
          {[0.42, 0.7].map((browThickness) => (
            <Row key={browThickness}>
              {(["bot-atlas", "bot-relay", "bot-scout"] as const).map((seed, i) =>
                [-1, 0, 0.5, 1].map((browGradient) => (
                  <Tile key={`${seed}-${browGradient}`} label={browThickness === 0.7 ? `${browGradient}` : ""}>
                    <FileCityBotAvatar
                      theme={theme}
                      seed={seed}
                      brows={(["angry", "flat", "worried"] as const)[i]}
                      browThickness={browThickness}
                      browGradient={browGradient}
                      size={72}
                    />
                  </Tile>
                )),
              )}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>CHANGING EXPRESSION — THE MOUTH SLIDES BETWEEN SHAPES</p>
        <Row>
          <ChangingExpression seed="bot-scout" size={120} showLabel />
          <ChangingExpression seed="bot-atlas" size={56} />
          <ChangingExpression seed="bot-relay" size={34} />
        </Row>
      </div>
      <div>
        <p style={heading}>LOOKING AROUND — EACH EYE MOVES AS ONE BLOCK</p>
        <Row>
          <LookingAround seed="bot-scout" size={120} />
          <LookingAround seed="bot-atlas" size={56} />
          <LookingAround seed="bot-relay" size={34} />
        </Row>
      </div>
      <div>
        <p style={heading}>EYE TINT — 0 (WHITE) TO 1 (BOT COLOUR)</p>
        <div style={{ display: "grid", gap: 12 }}>
          {["bot-atlas", "bot-relay", "bot-scout", "bot-nova"].map((seed) => (
            <Row key={seed}>
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((eyeTint) => (
                <Tile key={eyeTint} label={seed === "bot-nova" ? `${eyeTint}` : ""}>
                  <FileCityBotAvatar theme={theme} seed={seed} expression="happy" eyeTint={eyeTint} size={64} />
                </Tile>
              ))}
            </Row>
          ))}
        </div>
      </div>
      <div>
        <p style={heading}>LOOK DIRECTION</p>
        <Row>
          {LOOKS.map((look) => (
            <Tile key={look} label={look}>
              <FileCityBotAvatar theme={theme} seed="bot-relay" look={look} size={64} />
            </Tile>
          ))}
        </Row>
      </div>
    </div>
  ),
};

/** Does it survive the sizes the app actually uses (34 header, 44 row, 56 chip, 64 empty chat)? */
export const Sizes: Story = {
  args: { theme },
  render: () => (
    <div style={{ display: "grid", gap: 24 }}>
      {(["face", "letter"] as const).map((variant) => (
        <Row key={variant}>
          {[20, 28, 34, 44, 56, 64, 96, 160].map((size) => (
            <Tile key={size} label={`${size}`}>
              <FileCityBotAvatar
                theme={theme}
                seed="bot-scout"
                variant={variant}
                text="S"
                expression="happy"
                size={size}
              />
            </Tile>
          ))}
        </Row>
      ))}
    </div>
  ),
};

/** Knobs worth arguing about: grid density, panel shape, tile rounding, light theme. */
export const Options: Story = {
  args: { theme },
  render: () => (
    <div style={{ display: "grid", gap: 28 }}>
      <div>
        <p style={heading}>GRID DENSITY — 7 / 9 / 11 FILES</p>
        <Row>
          {[7, 9, 11].map((cells) => (
            <React.Fragment key={cells}>
              <FileCityBotAvatar theme={theme} seed="bot-atlas" expression="happy" cells={cells} size={88} />
              <FileCityBotAvatar theme={theme} seed="bot-atlas" variant="letter" text="AT" cells={cells} size={88} />
            </React.Fragment>
          ))}
        </Row>
      </div>
      <div>
        <p style={heading}>SHAPE AND TILE ROUNDING</p>
        <Row>
          <FileCityBotAvatar theme={theme} seed="bot-ember" expression="happy" size={88} />
          <FileCityBotAvatar theme={theme} seed="bot-ember" expression="happy" shape="circle" size={88} />
          <FileCityBotAvatar theme={theme} seed="bot-ember" expression="happy" squareRadius={0} size={88} />
          <FileCityBotAvatar theme={theme} seed="bot-ember" expression="happy" squareRadius={0.5} size={88} />
        </Row>
      </div>
      <div style={{ background: "#ffffff", padding: 16, borderRadius: 12 }}>
        <p style={{ ...heading, color: "#0f172a" }}>LIGHT THEME</p>
        <Row>
          {BOTS.slice(0, 3).map((bot) => (
            <FileCityBotAvatar key={bot.id} theme={iceTangerineTheme} seed={bot.id} expression="happy" size={72} />
          ))}
          {BOTS.slice(3).map((bot) => (
            <FileCityBotAvatar
              key={bot.id}
              theme={iceTangerineTheme}
              seed={bot.id}
              variant="letter"
              text={bot.name[0]}
              size={72}
            />
          ))}
        </Row>
      </div>
      <div>
        <p style={heading}>BOT COLOURS</p>
        <Row>
          {BOT_AVATAR_COLORS.map((color) => (
            <FileCityBotAvatar key={color} theme={theme} seed={color} primary={color} size={56} />
          ))}
        </Row>
      </div>
    </div>
  ),
};

const BORDER_OPTIONS: Array<{ label: string; props: Partial<React.ComponentProps<typeof FileCityBotAvatar>> }> = [
  { label: "before: both", props: { tileOutline: true, hairline: true } },
  { label: "hairline only", props: { hairline: true } },
  { label: "tile outlines only", props: { tileOutline: true } },
  { label: "neither (default)", props: {} },
  { label: "no panel", props: { panel: false } },
];

/**
 * Borders: the per-file outlines and the panel hairline, on and off, plus the
 * panel dropped entirely — each on the page background and on a list surface.
 */
export const Borders: Story = {
  args: { theme },
  render: () => (
    <div style={{ display: "grid", gap: 20 }}>
      {[theme.colors.background, theme.colors.surface, theme.colors.backgroundSecondary].map((surface, s) => (
        <div key={s} style={{ background: surface, padding: 20, borderRadius: 16, display: "grid", gap: 18 }}>
          <span style={caption}>{["on page background", "on list surface", "on the panel's own colour"][s]}</span>
          {[88, 44].map((size) => (
            <Row key={size} gap={28}>
              {BORDER_OPTIONS.map(({ label, props }) => (
                <Tile key={label} label={size === 88 ? label : ""}>
                  <div style={{ display: "flex", gap: 10 }}>
                    <FileCityBotAvatar theme={theme} seed="bot-atlas" expression="happy" size={size} {...props} />
                    <FileCityBotAvatar theme={theme} seed="bot-relay" variant="letter" text="R" size={size} {...props} />
                  </div>
                </Tile>
              ))}
            </Row>
          ))}
        </div>
      ))}
    </div>
  ),
};

type Status = "idle" | "thinking" | "replying" | "failed" | "away";

const STATUS_FACE: Record<Status, BotExpression> = {
  idle: "neutral",
  thinking: "thinking",
  replying: "talking",
  failed: "sad",
  away: "sleeping",
};

const STATUS_LINE: Record<Status, string> = {
  idle: "Shipped the fix — want the release notes?",
  thinking: "Thinking…",
  replying: "Replying…",
  failed: "Couldn't reach the repo. Tap to retry.",
  away: "Paused until Monday",
};

/**
 * The OpenBot conversations screen with the avatar wired to Bot state, in
 * both directions. The first row cycles idle → thinking → replying so the
 * gesture change is visible.
 */
export const InConversationList: Story = {
  args: { theme },
  render: () => {
    const Demo = () => {
      const cycle: Status[] = ["idle", "thinking", "replying"];
      const [tick, setTick] = useState(0);
      useEffect(() => {
        const timer = setInterval(() => setTick((t) => t + 1), 2600);
        return () => clearInterval(timer);
      }, []);
      const statuses: Status[] = [cycle[tick % cycle.length], "idle", "failed", "away"];

      const Phone: React.FC<{ variant: "face" | "letter" }> = ({ variant }) => (
        <div
          style={{
            width: 340,
            background: theme.colors.background,
            borderRadius: 28,
            padding: "20px 0 16px",
            border: `1px solid ${theme.colors.border}`,
          }}
        >
          <p style={{ ...heading, padding: "0 20px" }}>YOUR BOTS</p>
          <div style={{ display: "flex", gap: 16, padding: "0 20px 20px" }}>
            {BOTS.slice(0, 4).map((bot) => (
              <div key={bot.id} style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                <FileCityBotAvatar
                  theme={theme}
                  seed={bot.id}
                  variant={variant}
                  text={bot.name[0]}
                  expression="happy"
                  animated
                  size={56}
                />
                <span style={{ ...text, fontSize: 12 }}>{bot.name}</span>
              </div>
            ))}
          </div>
          <p style={{ ...heading, padding: "0 20px" }}>CONVERSATIONS</p>
          <div style={{ background: theme.colors.surface, margin: "0 12px", borderRadius: 14 }}>
            {BOTS.slice(0, 4).map((bot, i) => (
              <div
                key={bot.id}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  padding: "12px 14px",
                  borderTop: i ? `1px solid ${theme.colors.border}` : undefined,
                }}
              >
                <FileCityBotAvatar
                  theme={theme}
                  seed={bot.id}
                  variant={variant}
                  text={bot.name[0]}
                  expression={STATUS_FACE[statuses[i]]}
                  animated
                  size={44}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...text, fontSize: 15, fontWeight: 600 }}>{bot.name}</div>
                  <div
                    style={{
                      ...text,
                      fontSize: 13,
                      color:
                        statuses[i] === "thinking" || statuses[i] === "replying"
                          ? botAvatarColor(bot.id)
                          : theme.colors.textSecondary,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {STATUS_LINE[statuses[i]]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

      return (
        <div style={{ display: "flex", gap: 32 }}>
          <Phone variant="face" />
          <Phone variant="letter" />
        </div>
      );
    };
    return <Demo />;
  },
};
