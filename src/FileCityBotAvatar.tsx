import React, { useId } from 'react';
import type { Theme } from '@principal-ade/industry-theme';
import {
  computeBotAvatarLayout,
  type BotAvatarBrow,
  type BotAvatarCell,
  type BotAvatarLayoutOptions,
} from './botAvatarLayout';

export interface FileCityBotAvatarProps extends BotAvatarLayoutOptions {
  /** Rendered width and height in px. Default 44. */
  size?: number;
  /**
   * Optional theme — fills `color` / `background` when they aren't passed.
   * The Bot's own colour still comes from `primary` (or its `seed`).
   */
  theme?: Theme;
  /**
   * Bring the face to life: the eyes blink, `thinking` pulses its mouth dots
   * and `talking` moves its mouth. Off by default; ignored for letters and
   * when the viewer prefers reduced motion.
   */
  animated?: boolean;
  /** Fill the panel behind the grid. `false` lets the features float on the surface. Default true. */
  panel?: boolean;
  /** Trace the panel edge with a hairline. Default false. */
  hairline?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const ANIMATION_CSS = `
@keyframes fcba-blink { 0%, 90%, 100% { transform: scaleY(1); } 94%, 96% { transform: scaleY(0.14); } }
@keyframes fcba-dot { 0%, 60%, 100% { opacity: 0.3; } 30% { opacity: 1; } }
@keyframes fcba-talk { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.45); } }
.fcba-eye { transform-box: fill-box; transform-origin: 50% 100%; animation: fcba-blink 4.6s infinite; }
.fcba-dot { animation: fcba-dot 1.2s infinite; }
.fcba-talk { transform-box: fill-box; transform-origin: 50% 100%; animation: fcba-talk 0.42s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .fcba-eye, .fcba-dot, .fcba-talk { animation: none; } }
`;

const renderCell = (cell: BotAvatarCell, extra?: React.SVGProps<SVGRectElement>) => (
  <rect
    key={cell.key}
    x={cell.x}
    y={cell.y}
    width={cell.sq}
    height={cell.sq}
    rx={cell.rx}
    fill={cell.fill}
    stroke={cell.stroke}
    strokeWidth={cell.strokeWidth}
    {...extra}
  />
);

/**
 * A brow, centred on the origin: a bar whose thickness can slope from one end
 * to the other. The corners are rounded by drawing the outline inset by the
 * corner radius and stroking it back out with round joins.
 */
const BrowShape: React.FC<{ brow: BotAvatarBrow; paint: string }> = ({ brow, paint }) => {
  const [hLeft, hRight] =
    brow.side === 'left'
      ? [brow.heightOuter, brow.heightInner]
      : [brow.heightInner, brow.heightOuter];
  const r = Math.min(brow.rx, hLeft / 2, hRight / 2);
  const x = brow.width / 2 - r;
  const yL = hLeft / 2 - r;
  const yR = hRight / 2 - r;
  return (
    <polygon
      points={`${-x},${-yL} ${x},${-yR} ${x},${yR} ${-x},${yL}`}
      fill={paint}
      stroke={paint}
      strokeWidth={r * 2}
      strokeLinejoin="round"
    />
  );
};

/**
 * A Bot's avatar in the brand's "file city" language: the same top-down grid
 * of file squares as {@link FileCityLogo}, on a denser 7×7 grid, where the
 * lit files either spell the Bot's initial(s) or form a face whose
 * `expression` and `look` can follow what the Bot is doing.
 */
export const FileCityBotAvatar: React.FC<FileCityBotAvatarProps> = ({
  size = 44,
  theme,
  animated = false,
  panel = true,
  hairline: showHairline = false,
  className,
  style,
  ...options
}) => {
  const uid = useId().replace(/:/g, '');
  const layout = computeBotAvatarLayout({
    ...options,
    color: options.color ?? theme?.colors.text,
    background:
      options.background ?? theme?.colors.backgroundSecondary ?? theme?.colors.background,
  });
  const { cells, view, radius, bgColor, baseColor, expression } = layout;
  const animate = animated && layout.variant === 'face';

  // Offset each Bot's blink so a list of avatars doesn't blink in unison.
  const seedSum = Array.from(options.seed ?? '').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const blinkDelay = `-${((seedSum * 0.37) % 4.6).toFixed(2)}s`;
  const hairline = 0.75;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${view} ${view}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={layout.label}
      className={className}
      style={{ display: 'block', flexShrink: 0, ...style }}
    >
      <defs>
        <clipPath id={`fcba-${uid}`}>
          <rect x={0} y={0} width={view} height={view} rx={radius} />
        </clipPath>
        {animate && <style>{ANIMATION_CSS}</style>}
        {layout.brows
          .filter((brow) => brow.fillInner !== brow.fillOuter)
          .map((brow) => (
            // Runs along the bar; the inner end is the one nearest the other eye.
            <linearGradient
              key={brow.side}
              id={`fcba-brow-${brow.side}-${uid}`}
              gradientUnits="userSpaceOnUse"
              x1={-brow.width / 2}
              y1={0}
              x2={brow.width / 2}
              y2={0}
            >
              <stop offset="0%" stopColor={brow.side === 'left' ? brow.fillOuter : brow.fillInner} />
              <stop offset="100%" stopColor={brow.side === 'left' ? brow.fillInner : brow.fillOuter} />
            </linearGradient>
          ))}
      </defs>
      <g clipPath={`url(#fcba-${uid})`}>
        {panel && <rect x={0} y={0} width={view} height={view} fill={bgColor} />}
        {cells.map((cell) => renderCell(cell))}
        {layout.eyes.map((eye) => {
          // Closed eyes don't blink; a wink keeps its closed eye shut.
          const blinks = animate && !eye.closed;
          return (
            // The eye is one block. Its position lives on the group so that a
            // change of `look` slides the whole eye, and the blink squashes
            // the block inside it.
            <g
              key={eye.side}
              transform={`translate(${eye.x} ${eye.y})`}
              style={
                animate
                  ? {
                      transform: `translate(${eye.x}px, ${eye.y}px)`,
                      transition: 'transform 0.24s cubic-bezier(0.3, 1.3, 0.5, 1)',
                    }
                  : undefined
              }
            >
              <rect
                x={0}
                y={0}
                width={eye.width}
                height={eye.height}
                rx={eye.rx}
                fill={eye.fill}
                className={blinks ? 'fcba-eye' : undefined}
                style={{
                  ...(blinks ? { animationDelay: blinkDelay } : {}),
                  ...(animate ? { transition: 'height 0.18s ease-out' } : {}),
                }}
              />
            </g>
          );
        })}
        {layout.brows.map((brow) => {
          // Both brows stay mounted so they can rise, tilt and fade.
          if (!animate && !brow.visible) return null;
          return (
            <g
              key={brow.side}
              transform={`translate(${brow.cx} ${brow.cy}) rotate(${brow.rotate})`}
              opacity={brow.visible ? 1 : 0}
              style={
                animate
                  ? {
                      transform: `translate(${brow.cx}px, ${brow.cy}px) rotate(${brow.rotate}deg)`,
                      transition:
                        'transform 0.26s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.18s ease-out',
                    }
                  : undefined
              }
            >
              <BrowShape brow={brow} paint={
                brow.fillInner !== brow.fillOuter
                  ? `url(#fcba-brow-${brow.side}-${uid})`
                  : brow.fill
              } />
            </g>
          );
        })}
        {layout.mouth.map((file) => {
          // All five mouth files stay mounted; an expression change slides
          // each to its new place and fades the unused ones out.
          if (!animate && !file.visible) return null;
          const motion =
            expression === 'talking' ? 'fcba-talk' : expression === 'thinking' ? 'fcba-dot' : undefined;
          return (
            <g
              key={file.index}
              transform={`translate(${file.x} ${file.y})`}
              opacity={file.visible ? 1 : 0}
              style={
                animate
                  ? {
                      transform: `translate(${file.x}px, ${file.y}px)`,
                      transition:
                        'transform 0.26s cubic-bezier(0.3, 1.3, 0.5, 1), opacity 0.18s ease-out',
                    }
                  : undefined
              }
            >
              <rect
                x={0}
                y={0}
                width={file.width}
                height={file.height}
                rx={file.rx}
                fill={file.fill}
                className={animate && file.visible ? motion : undefined}
                style={
                  animate
                    ? {
                        transition: 'height 0.2s ease-out',
                        animationDelay:
                          motion === 'fcba-dot'
                            ? `${file.index * 0.1}s`
                            : motion === 'fcba-talk'
                              ? `${(file.index % 2) * 0.09}s`
                              : undefined,
                      }
                    : undefined
                }
              />
            </g>
          );
        })}
      </g>
      {panel && showHairline && <rect
        x={hairline / 2}
        y={hairline / 2}
        width={view - hairline}
        height={view - hairline}
        rx={Math.max(0, radius - hairline / 2)}
        fill="none"
        stroke={`${baseColor.length === 7 ? baseColor : '#f8fafc'}24`}
        strokeWidth={hairline}
      />}
    </svg>
  );
};
