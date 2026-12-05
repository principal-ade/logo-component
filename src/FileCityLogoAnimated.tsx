import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  computeFileCityLayout,
  fileCityLabel,
  FileCityPanel,
  type FileCityLogoProps,
} from './FileCityLogo';

export interface FileCityLogoAnimatedProps extends FileCityLogoProps {
  /**
   * Min / max number of cells in each group. The cells in a group reveal
   * one at a time (`cellMs` apart); then the build holds for `pauseMs`
   * before the next group. Default 5–10.
   */
  batchMin?: number;
  batchMax?: number;
  /** Milliseconds between cells within a group. Default 185. */
  cellMs?: number;
  /** Milliseconds to hold after a group completes, before the next. Default 900. */
  pauseMs?: number;
  /**
   * Draw a connector line threading the cells of the active group in reveal
   * order — it grows as each cell appears, then fades out during the pause.
   * Default true.
   */
  connectors?: boolean;
  /** Connector color. Defaults to the accent (falling back to primary). */
  connectorColor?: string;
  /**
   * How many samples a full-weight (letter) cell needs before it reaches
   * full intensity. City files need proportionally fewer (by their lower
   * weight), so the letter builds up gradually while the city pops in.
   * Default 1 — every square is touched exactly once and pops to full.
   * Raise it (e.g. 3) for the gradual heatmap build-up. */
  buildSteps?: number;
  /** Start playing on mount. Default true. */
  autoPlay?: boolean;
  /** Replay key — change this value to restart the animation. */
  playKey?: string | number;
  /** Called once the heatmap has fully resolved. */
  onComplete?: () => void;
  /**
   * Bring a face into the animation — the same eyes-and-mouth as
   * `FileCityBotAvatar`, in the logo's own colours.
   * - `'watch'`: a pair of eyes is there from the start, following each
   *   group of files as it lights up; when the P is complete the eyes'
   *   files slide into the P and the sheen plays.
   * - `'wake'`: the build plays as usual; then, in place of the sheen, the
   *   P's files slide into a face that smiles, blinks and winks, and slide
   *   back.
   * Only applies to the plain centred `mark="P"` (at any `margin`). Default
   * `'none'`.
   */
  face?: 'none' | 'watch' | 'wake';
}

/** Where the face overlay is in its performance. `null` = not on stage. */
interface FacePose {
  /** Files parked on the P's squares, or arranged as the face. */
  at: 'home' | 'face';
  /** Each eye's four files are covered by one solid block. */
  blocks: boolean;
  /** Show the mouth. The watching face is eyes only. */
  mouth: boolean;
  smile: boolean;
  blink: boolean;
  wink: boolean;
  /** Fades the whole overlay in. */
  visible: boolean;
  /** The overlay's files *are* the P for now — hide the real letter cells. */
  hideLetters: boolean;
}

type FacePart = 'eyeL' | 'eyeR' | 'mouth';

// Each lit file of the P and the face square it slides to, as [col, row] on
// the 7×7 grid. The P has ten files and the face needs eleven (two 2×2 eyes
// and a three-file mouth), so the last one starts stacked on the P's foot.
const FACE_MOVES: Array<{ home: [number, number]; face: [number, number]; part: FacePart }> = [
  { home: [2, 1], face: [1, 1], part: 'eyeL' },
  { home: [3, 1], face: [2, 1], part: 'eyeL' },
  { home: [2, 2], face: [1, 2], part: 'eyeL' },
  { home: [2, 3], face: [2, 2], part: 'eyeL' },
  { home: [4, 1], face: [5, 1], part: 'eyeR' },
  { home: [4, 2], face: [5, 2], part: 'eyeR' },
  { home: [3, 3], face: [4, 1], part: 'eyeR' },
  { home: [4, 3], face: [4, 2], part: 'eyeR' },
  { home: [2, 4], face: [2, 5], part: 'mouth' },
  { home: [2, 5], face: [3, 5], part: 'mouth' },
  { home: [2, 5], face: [4, 5], part: 'mouth' },
];
// The smile's upturned corners, which pop in beside the mouth.
const SMILE_CORNERS: Array<[number, number]> = [
  [1, 4],
  [5, 4],
];

function lighten(color: string, t: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const ch = (i: number) => {
    const v = parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.round(v + (255 - v) * t)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(0)}${ch(1)}${ch(2)}`;
}

// CSS keyframe name for the connector draw-on. CSS animations restart on
// element remount (unlike SMIL's document-timeline `begin`), so each group's
// freshly-keyed connector draws from the start.
const CONN_DRAW = 'fc-conn-draw';
// Node dots pop in (scale + fade) as the trail reaches each one.
const DOT_POP = 'fc-dot-pop';
// Once resolved, a soft sheen sweeps diagonally across the mark.
const SHEEN = 'fc-sheen';

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Animated file-city mark: the squares accumulate like a heatmap. Each tick
 * a batch of cells gets a "sample" added; letter cells weigh more so they
 * take several samples to reach full intensity while city files resolve
 * quickly. Once the summed weights fill in, the logo holds on screen.
 */
export const FileCityLogoAnimated: React.FC<FileCityLogoAnimatedProps> = (props) => {
  const uid = useId().replace(/:/g, '');
  const {
    width = 150,
    height = 150,
    batchMin = 5,
    batchMax = 10,
    cellMs = 185,
    pauseMs = 900,
    buildSteps = 1,
    connectors = true,
    connectorColor,
    autoPlay = true,
    playKey,
    onComplete,
    face: faceMode = 'none',
  } = props;
  const watch = faceMode === 'watch';
  const wake = faceMode === 'wake';

  // The trail line is a light grey (close to white); the nodes it threads
  // to are marked with accent-colored dots so the destinations pop.
  const trailColor = connectorColor ?? '#e5e7eb';
  const dotColor =
    props.accent ??
    props.theme?.colors.accent ??
    props.primary ??
    props.theme?.colors.primary ??
    '#22d3ee';

  const { cells, extras, ribbon, bgColor, baseColor, rounded, opacity, mark, gloss } = useMemo(
    () => computeFileCityLayout(props),
    // Re-derive only when an input that affects layout changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      props.mark,
      props.primary,
      props.accent,
      props.color,
      props.background,
      props.theme,
      props.cells,
      props.highlight,
      props.trail,
      props.gradient,
      props.rounded,
      props.margin,
      props.aiCard,
      props.opacity,
      props.gloss,
      props.squareRadius,
      props.devRibbon,
    ],
  );

  // Per-cell number of samples to fully reveal it (>=1; letter cells take
  // `buildSteps`, city cells proportionally fewer by their weight).
  const stepsFor = useMemo(
    () => cells.map((cell) => Math.max(1, Math.round(cell.weight * buildSteps))),
    [cells, buildSteps],
  );

  // The pool of pending samples: each cell index repeated `steps` times,
  // shuffled deterministically so the batches scatter across the grid,
  // then sliced into groups of `batchMin`..`batchMax`.
  const groups = useMemo(() => {
    const p: number[] = [];
    stepsFor.forEach((n, i) => {
      for (let k = 0; k < n; k++) p.push(i);
    });
    const shuffle = mulberry32(0x5eed + cells.length);
    for (let i = p.length - 1; i > 0; i--) {
      const j = Math.floor(shuffle() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    const sizeRand = mulberry32(0xb47c4 + cells.length);
    const g: number[][] = [];
    let i = 0;
    while (i < p.length) {
      const size = batchMin + Math.floor(sizeRand() * (batchMax - batchMin + 1));
      g.push(p.slice(i, i + size));
      i += size;
    }
    return g;
  }, [stepsFor, cells.length, batchMin, batchMax]);

  // `progress[i]` = samples applied to cell i. Once every group has been
  // walked the animation is done and the logo holds.
  const [progress, setProgress] = useState<number[]>(() => cells.map(() => 0));
  const [done, setDone] = useState(false);
  // The sheen used to start the moment the build finished; with a watching
  // face it waits until the face has merged into the P.
  const [sheen, setSheen] = useState(false);
  const [face, setFace] = useState<FacePose | null>(null);
  // Which way the eyes are looking, in grid squares.
  const [look, setLook] = useState<[number, number]>([0, 0]);

  // Face geometry — only for the plain centred P on its 7×7 grid, where the
  // face's squares line up with the logo's.
  const faceGeo = useMemo(() => {
    if (faceMode === 'none' || mark !== 'P' || cells.length < 2) return null;
    const letters = cells.filter((cell) => cell.isLetter);
    const side = Math.max(...cells.map((cell) => cell.c)) + 1;
    const minC = Math.min(...letters.map((cell) => cell.c));
    const minR = Math.min(...letters.map((cell) => cell.r));
    // The face is authored with the P at column 2, row 1 (the 7×7 logo).
    // Shift it to wherever the P actually sits — e.g. the edge-to-edge 5×5
    // `margin={0}` mark — and bail if it wouldn't fit on the grid.
    const dc = minC - 2;
    const dr = minR - 1;
    const fits = [...FACE_MOVES.map((m) => m.face), ...SMILE_CORNERS].every(
      ([c, r]) => c + dc >= 0 && c + dc < side && r + dr >= 0 && r + dr < side,
    );
    const isPlainP = FACE_MOVES.every((m) =>
      letters.some((l) => l.c === m.home[0] + dc && l.r === m.home[1] + dr),
    );
    if (letters.length !== 10 || !fits || !isPlainP) return null;
    const a = cells[0];
    const b = cells.find((cell) => cell.c !== a.c)!;
    const pitch = (b.x - a.x) / (b.c - a.c);
    const at = (c: number, r: number) => ({
      x: a.x + (c + dc - a.c) * pitch,
      y: a.y + (r + dr - a.r) * pitch,
    });
    const primary = props.primary ?? props.theme?.colors.primary ?? '#22d3ee';
    const tiles = FACE_MOVES.map((move, i) => {
      const cell = letters.find(
        (l) => l.c === move.home[0] + dc && l.r === move.home[1] + dr,
      )!;
      return {
        key: `face-${i}`,
        part: move.part,
        home: at(...move.home),
        face: at(...move.face),
        fill: cell.fill,
        stroke: cell.stroke,
        strokeWidth: cell.strokeWidth,
      };
    });
    const block = (c: number) => ({ ...at(c, 1), size: pitch + a.sq });
    return {
      pitch,
      sq: a.sq,
      rx: a.rx,
      tiles,
      eyeColor: lighten(primary, 0.6),
      // Match the mouth's own files, which carry the P's gradient shade.
      mouthColor: tiles[tiles.length - 1].fill,
      eyes: { eyeL: block(1), eyeR: block(4) },
      corners: SMILE_CORNERS.map(([c, r]) => at(c, r)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, mark, faceMode, props.primary, props.theme]);
  // The connector for the active group: which group it traces, and whether
  // it's drawing on (during the reveal) or fading out (during the pause).
  const [conn, setConn] = useState<{ group: number; fading: boolean } | null>(null);
  const groupRef = useRef(0);
  const memberRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Drive the accumulation. Re-runs whenever the layout, timing, or the
  // explicit `playKey` changes — that's our "replay."
  useEffect(() => {
    // Respect reduced-motion: jump straight to the resolved logo.
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    groupRef.current = 0;
    memberRef.current = 0;
    setProgress(cells.map(() => 0));
    setConn(null);
    setDone(false);
    setSheen(false);
    setLook([0, 0]);
    setFace(null);

    if (!autoPlay || cells.length === 0 || reduce) {
      setProgress(stepsFor.slice());
      setDone(true);
      setSheen(true);
      onCompleteRef.current?.();
      return;
    }

    let timer: ReturnType<typeof setTimeout>;
    let fadeTimer: ReturnType<typeof setTimeout>;
    let blinkTimer: ReturnType<typeof setTimeout>;
    let enterTimer: ReturnType<typeof setTimeout>;
    // The watching face is on stage before the first file appears.
    if (watch && faceGeo) {
      setFace({
        at: 'face',
        blocks: true,
        mouth: false,
        smile: false,
        blink: false,
        wink: false,
        visible: false,
        hideLetters: false,
      });
      enterTimer = setTimeout(() => setFace((f) => f && { ...f, visible: true }), 40);
    }
    // Hold the finished trail on screen before it fades, so the completed
    // group lingers a beat. Keep linger + fade within the pause.
    const lingerMs = Math.max(0, Math.min(pauseMs - fadeMs - 40, 450));

    // Reveal one cell per step. Within a group the steps are `cellMs`
    // apart; finishing a group schedules the next one after `pauseMs`.
    const step = () => {
      const gi = groupRef.current;
      if (gi >= groups.length) {
        setDone(true);
        onCompleteRef.current?.();
        return;
      }
      const group = groups[gi];
      const mi = memberRef.current;
      const idx = group[mi];
      // The eyes turn once per group, towards where most of it is, rather
      // than darting to every file as it lights up.
      if (watch && faceGeo && mi === 0) {
        const c = group.reduce((sum, i) => sum + cells[i].c, 0) / group.length;
        const r = group.reduce((sum, i) => sum + cells[i].r, 0) / group.length;
        const mid = (Math.max(...cells.map((cell) => cell.c)) + 0) / 2;
        setLook([c < mid - 0.4 ? -1 : c > mid + 0.4 ? 1 : 0, r < mid - 0.6 ? -1 : r > mid + 0.6 ? 1 : 0]);
      }
      setProgress((prev) => {
        const next = prev.slice();
        next[idx] = Math.min(stepsFor[idx], next[idx] + 1);
        return next;
      });

      const lastInGroup = mi + 1 >= group.length;
      // Start the connector drawing on when the group begins.
      if (mi === 0) setConn({ group: gi, fading: false });
      if (lastInGroup) {
        // The trail is fully drawn — hold it for `lingerMs`, then flip to
        // fading so it dissolves before the next group begins.
        fadeTimer = setTimeout(
          () => setConn({ group: gi, fading: true }),
          lingerMs,
        );
        // …and blink once the group is done.
        if (watch && faceGeo) {
          setFace((f) => f && { ...f, blink: true });
          blinkTimer = setTimeout(() => setFace((f) => f && { ...f, blink: false }), 140);
        }
        groupRef.current = gi + 1;
        memberRef.current = 0;
        timer = setTimeout(step, pauseMs);
      } else {
        memberRef.current = mi + 1;
        timer = setTimeout(step, cellMs);
      }
    };

    timer = setTimeout(step, cellMs);
    return () => {
      clearTimeout(timer);
      clearTimeout(fadeTimer);
      clearTimeout(blinkTimer);
      clearTimeout(enterTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, groups, stepsFor, cellMs, pauseMs, autoPlay, playKey, watch, faceGeo]);

  // Everything after the build: the watching face merges into the P, the
  // sheen plays, then (for `wake`) the P turns into a face and back.
  useEffect(() => {
    if (!done) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!faceGeo || reduce || !autoPlay) {
      setFace(null);
      setSheen(true);
      return;
    }
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    let t = 0;
    const at = (delay: number, fn: () => void) => {
      t += delay;
      timers.push(setTimeout(fn, t));
    };
    const pose = (patch: Partial<FacePose>) => setFace((f) => f && { ...f, ...patch });

    if (watch) {
      // The eyes settle, blink once at the finished mark, then their files
      // slide home into the P.
      setLook([0, 0]);
      pose({ blink: false });
      at(650, () => pose({ blink: true }));
      at(150, () => pose({ blink: false }));
      at(350, () => pose({ blocks: false, at: 'home' }));
      at(700, () => setFace(null));
    }
    // The waking face is the flourish for `wake`, so it skips the sheen.
    if (!wake) at(0, () => setSheen(true));
    if (wake) {
      // A beat on the finished mark, then stand-in files take over from the
      // P's own and slide into a face.
      at(700, () =>
        setFace({
          at: 'home',
          blocks: false,
          mouth: true,
          smile: false,
          blink: false,
          wink: false,
          visible: true,
          hideLetters: true,
        }),
      );
      at(60, () => pose({ at: 'face' }));
      at(600, () => pose({ blocks: true, smile: true }));
      at(700, () => pose({ blink: true }));
      at(140, () => pose({ blink: false }));
      at(600, () => pose({ wink: true }));
      at(420, () => pose({ wink: false }));
      at(650, () => pose({ blocks: false, smile: false, at: 'home' }));
      at(700, () => setFace(null));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, playKey, faceGeo, watch, wake, autoPlay]);

  // Easing for the per-cell fill-in so each sample lands softly.
  const ease = (t: number) => 1 - Math.pow(1 - t, 2);

  // Connector geometry — the full path through the active group's cell
  // centers (drawn on with stroke-dashoffset, so we render every point up
  // front and animate the reveal).
  const sq = cells.length ? cells[0].sq : 1;
  const centerOf = (idx: number) => ({
    x: cells[idx].x + cells[idx].sq / 2,
    y: cells[idx].y + cells[idx].sq / 2,
  });
  const connGroup = conn ? groups[conn.group] : null;
  // Build a gently-curved path through the node centers (Catmull-Rom →
  // cubic Béziers). It still passes exactly through every dot, just with a
  // soft bend between them instead of straight segments. `k` is the curve
  // strength — small keeps it subtle.
  const smoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length < 2) return null;
    if (pts.length === 2)
      return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;
    const k = 0.2;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] ?? p2;
      const cp1x = p1.x + (p2.x - p0.x) * k;
      const cp1y = p1.y + (p2.y - p0.y) * k;
      const cp2x = p2.x - (p3.x - p1.x) * k;
      const cp2y = p2.y - (p3.y - p1.y) * k;
      d += ` C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p2.x} ${p2.y}`;
    }
    return d;
  };
  const connectorPath =
    connGroup && connGroup.length > 1
      ? smoothPath(connGroup.map((idx) => centerOf(idx)))
      : null;
  // Draw the trail on across the group's reveal (so the line reaches each
  // cell about as it lights up); fade should finish inside the pause.
  const drawMs = connGroup ? Math.max(cellMs, (connGroup.length - 1) * cellMs) : 0;
  const fadeMs = Math.max(120, Math.min(pauseMs - 60, 360));

  // One cell as a <rect>.
  const renderCell = (cell: (typeof cells)[number], i: number) => {
    const reveal = done ? 1 : ease(progress[i] / stepsFor[i]);
    if (reveal <= 0) return null;
    // While the stand-in files are performing, they are the P.
    if (cell.isLetter && face?.hideLetters) return null;
    return (
      <rect
        key={cell.key}
        x={cell.x}
        y={cell.y}
        width={cell.sq}
        height={cell.sq}
        rx={cell.rx}
        fill={cell.fill}
        fillOpacity={reveal}
        stroke={cell.stroke}
        strokeWidth={cell.strokeWidth}
        strokeOpacity={reveal}
      />
    );
  };

  const showTrail = connectors && connectorPath && conn && !done;
  const fadeStyle = {
    transition: `opacity ${fadeMs}ms ease`,
    opacity: conn?.fading ? 0 : 1,
  } as const;
  const maskId = `conn-mask-${uid}-${conn?.group ?? 0}`;
  const lineW = Math.max(0.6, sq * 0.12);
  const dotR = Math.max(1.4, sq * 0.27);
  const segCount = connGroup ? connGroup.length - 1 : 0;

  // The trail line (drawn-on dashed path) on its own layer.
  const trailLine = showTrail ? (
    <g key={`conn-line-${conn!.group}`} style={fadeStyle}>
      <style>{`@keyframes ${CONN_DRAW}{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes ${DOT_POP}{from{opacity:0;transform:scale(0.2)}to{opacity:1;transform:scale(1)}}`}</style>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
          <path
            d={connectorPath!}
            fill="none"
            stroke="#fff"
            strokeWidth={lineW * 2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1}
            style={{ animation: `${CONN_DRAW} ${drawMs}ms linear forwards` }}
          />
        </mask>
      </defs>
      <path
        d={connectorPath!}
        fill="none"
        stroke={trailColor}
        strokeWidth={lineW}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${sq * 0.18} ${sq * 0.14}`}
        mask={`url(#${maskId})`}
        opacity={0.9}
      />
    </g>
  ) : null;

  // The accent node-dots — always the topmost trail layer so they read as
  // markers even when the line tucks behind the blocks.
  const trailDots = showTrail ? (
    <g key={`conn-dots-${conn!.group}`} style={fadeStyle}>
      {connGroup!.map((idx, i) => {
        const p = centerOf(idx);
        const delay = segCount > 0 ? (i / segCount) * drawMs : 0;
        return (
          <circle
            key={`dot-${idx}-${i}`}
            cx={p.x}
            cy={p.y}
            r={dotR}
            fill={dotColor}
            style={{
              transformBox: 'fill-box',
              transformOrigin: 'center',
              animation: `${DOT_POP} 220ms ease-out ${delay}ms both`,
            }}
          />
        );
      })}
    </g>
  ) : null;

  // The face: eleven files that slide between the P's squares and the face's,
  // a solid block over each eye, and the smile's two corner files.
  const slide = 'cubic-bezier(0.3, 1.25, 0.5, 1)';
  const faceLayer =
    face && faceGeo ? (
      <g style={{ opacity: face.visible ? 1 : 0, transition: 'opacity 320ms ease', pointerEvents: 'none' }}>
        {faceGeo.tiles.map((tile, i) => {
          const pos = face.at === 'face' ? tile.face : tile.home;
          const isEye = tile.part !== 'mouth';
          const covered = isEye && face.blocks;
          return (
            <rect
              key={tile.key}
              x={0}
              y={0}
              width={faceGeo.sq}
              height={faceGeo.sq}
              rx={faceGeo.rx}
              stroke={tile.stroke}
              strokeWidth={tile.strokeWidth}
              style={{
                transform: `translate(${pos.x}px, ${pos.y}px)`,
                fill: face.at === 'face' && isEye ? faceGeo.eyeColor : tile.fill,
                opacity: covered || (!isEye && !face.mouth) ? 0 : 1,
                // Hide under the eye block only once it has faded in.
                transition: `transform 560ms ${slide} ${i * 22}ms, fill 420ms ease ${i * 22}ms, opacity 0ms linear ${covered ? 170 : 0}ms`,
              }}
            />
          );
        })}
        <g
          style={{
            transform: `translate(${look[0] * faceGeo.pitch}px, ${look[1] * faceGeo.pitch}px)`,
            // A slow, even glide — no snap or overshoot.
            transition: 'transform 700ms cubic-bezier(0.45, 0, 0.25, 1)',
          }}
        >
          {(['eyeL', 'eyeR'] as const).map((key) => {
            const eye = faceGeo.eyes[key];
            const shut = face.blink || (face.wink && key === 'eyeR');
            return (
              <rect
                key={key}
                x={eye.x}
                y={eye.y}
                width={eye.size}
                height={eye.size}
                rx={Math.max(faceGeo.rx, faceGeo.sq * 0.14)}
                fill={faceGeo.eyeColor}
                style={{
                  opacity: face.blocks ? 1 : 0,
                  transformBox: 'fill-box',
                  transformOrigin: '50% 100%',
                  transform: `scaleY(${shut ? 0.16 : 1})`,
                  transition: 'opacity 170ms ease, transform 110ms ease-out',
                }}
              />
            );
          })}
        </g>
        {faceGeo.corners.map((corner, i) => (
          <rect
            key={`corner-${i}`}
            x={corner.x}
            y={corner.y}
            width={faceGeo.sq}
            height={faceGeo.sq}
            rx={faceGeo.rx}
            fill={faceGeo.mouthColor}
            style={{
              opacity: face.smile ? 1 : 0,
              transformBox: 'fill-box',
              transformOrigin: 'center',
              transform: `scale(${face.smile ? 1 : 0.3})`,
              transition: `opacity 200ms ease, transform 260ms ${slide}`,
            }}
          />
        ))}
      </g>
    ) : null;

  return (
    <FileCityPanel
      width={width}
      height={height}
      bgColor={bgColor}
      baseColor={baseColor}
      rounded={rounded}
      opacity={opacity}
      gloss={gloss}
      ribbon={ribbon}
      label={fileCityLabel(mark)}
    >
      {/* Base pass: every cell. */}
      {/* The watching eyes sit behind the city, so the files being drawn
          land on top of them. */}
      {face && !face.hideLetters ? faceLayer : null}
      {cells.map((cell, i) => renderCell(cell, i))}
      {/* The waking face is made of the P's own files, so it's on top. */}
      {face && face.hideLetters ? faceLayer : null}
      {/* The trail line and its accent node-dots ride on top of the city. */}
      {trailLine}
      {trailDots}
      {done ? extras : null}
      {/* Once resolved, a diagonal sheen sweeps across the mark — a bright
          band clipped to the blocks, translated left → right and then
          resting off-screen before the next pass. */}
      {sheen ? (
        <>
          <style>{`@keyframes ${SHEEN}{from{transform:translateX(-120px)}to{transform:translateX(120px)}}`}</style>
          <defs>
            <clipPath id={`sheen-clip-${uid}`}>
              {cells.map((cell) => (
                <rect
                  key={cell.key}
                  x={cell.x}
                  y={cell.y}
                  width={cell.sq}
                  height={cell.sq}
                  rx={cell.rx}
                />
              ))}
            </clipPath>
            <linearGradient id={`sheen-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity={0} />
              <stop offset="42%" stopColor="#fff" stopOpacity={0} />
              <stop offset="50%" stopColor="#fff" stopOpacity={0.5} />
              <stop offset="58%" stopColor="#fff" stopOpacity={0} />
              <stop offset="100%" stopColor="#fff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <g clipPath={`url(#sheen-clip-${uid})`} style={{ pointerEvents: 'none' }}>
            <g style={{ animation: `${SHEEN} 1.1s ease-in-out forwards` }}>
              <rect x={-20} y={-20} width={140} height={140} fill={`url(#sheen-grad-${uid})`} />
            </g>
          </g>
        </>
      ) : null}
    </FileCityPanel>
  );
};
