import type { Competition } from "./types";

export const MAP_LAYOUT_PREFERRED_GAP = 32;
export const MAP_LAYOUT_MIN_GAP = 24;

export const DEFAULT_MAP_LAYOUT_PADDING = {
  top: 30,
  right: 28,
  bottom: 54,
  left: 56,
} as const;

export type MapLayoutPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type MapLayoutOptions = {
  padding?: number | Partial<MapLayoutPadding>;
  preferredGap?: number;
  minimumGap?: number;
  swapPasses?: number;
};

export type MapLayoutPosition = {
  id: string;
  x: number;
  y: number;
};

export type CompetitionMapSignals = {
  /** 0 is a quick entry, 1 is a long-running commitment. */
  timeCommitment: number;
  /** 0 is a prescribed task, 1 is a self-directed project. */
  autonomy: number;
};

type PlotRect = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
};

type HexCell = {
  index: number;
  x: number;
  y: number;
};

type TargetPoint = {
  competition: Competition;
  density: number;
  effortBand: number;
  targetX: number;
  targetY: number;
  cell?: HexCell;
};

const FORMAT_WORK: Readonly<Record<string, number>> = {
  quiz: 0.03,
  klausur: 0.06,
  aufgabe: 0.08,
  aufgaben: 0.08,
  olympiade: 0.12,
  essay: 0.32,
  recherche: 0.45,
  kreativ: 0.48,
  experiment: 0.52,
  praesentation: 0.58,
  live_challenge: 0.64,
  turnier: 0.68,
  camp: 0.7,
  projekt: 0.72,
  pitch: 0.8,
  prototyp: 0.9,
};

const FORMAT_AUTONOMY: Readonly<Record<string, number>> = {
  quiz: 0.02,
  klausur: 0.04,
  aufgabe: 0.06,
  aufgaben: 0.06,
  olympiade: 0.08,
  live_challenge: 0.3,
  turnier: 0.35,
  experiment: 0.48,
  essay: 0.5,
  recherche: 0.58,
  kreativ: 0.64,
  praesentation: 0.68,
  camp: 0.7,
  projekt: 0.8,
  pitch: 0.88,
  prototyp: 0.94,
};

const KIND_AUTONOMY: Readonly<Record<string, number>> = {
  aufgabe: 0.08,
  task: 0.08,
  hybrid: 0.5,
  projekt: 0.82,
  project: 0.82,
  business: 0.88,
};

const MATURITY_AUTONOMY: Readonly<Record<string, number>> = {
  training: 0,
  wettbewerb: 0.05,
  keine_idee: 0.12,
  idee: 0.38,
  konzept: 0.62,
  prototyp: 0.85,
  pilot: 1,
};

const EFFORT_TARGET: Readonly<Record<number, number>> = {
  1: 0.14,
  2: 0.5,
  3: 0.86,
};

const SQRT_THREE_OVER_TWO = Math.sqrt(3) / 2;
const FLOAT_EPSILON = 1e-9;

function clamp(value: number, minimum = 0, maximum = 1) {
  return Math.max(minimum, Math.min(maximum, value));
}

function normalizeToken(value: string) {
  return value.trim().toLocaleLowerCase("de").replace(/[\s-]+/g, "_");
}

function normalizedEffort(competition: Competition) {
  const raw = Number(competition.facets?.aufwandStufe ?? competition.effort);
  if (!Number.isFinite(raw)) return 2;
  if (raw <= 1.5) return 1;
  if (raw >= 2.5) return 3;
  return 2;
}

function meanTokenSignal(
  values: readonly string[] | undefined,
  signals: Readonly<Record<string, number>>,
  fallback: number,
) {
  if (!values?.length) return fallback;
  const scores = values.map((value) => signals[normalizeToken(value)] ?? fallback);
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}

/**
 * Derives honest, continuous map targets from the coarse source taxonomy.
 * Effort remains the dominant x signal; related workflow evidence only orders
 * competitions inside the same broad effort band.
 */
export function deriveCompetitionMapSignals(competition: Competition): CompetitionMapSignals {
  const effort = normalizedEffort(competition);
  const effortTarget = EFFORT_TARGET[effort];
  const funnelLength = competition.funnel?.length ?? 0;
  const roundDepth = funnelLength > 0 ? clamp((funnelLength - 1) / 5) : 0.4;
  const formatWork = meanTokenSignal(competition.facets?.formate, FORMAT_WORK, 0.45);
  const timeCommitment = clamp(
    effortTarget + 0.07 * (roundDepth - 0.4) + 0.05 * (formatWork - 0.45),
    0.06,
    0.94,
  );

  const kindAutonomy = KIND_AUTONOMY[normalizeToken(competition.kind)] ?? 0.5;
  const formatAutonomy = meanTokenSignal(
    competition.facets?.formate,
    FORMAT_AUTONOMY,
    0.5,
  );
  const maturityValues = competition.facets?.reifegrad ?? [];
  const maturityAutonomy = maturityValues.length
    ? Math.max(
        ...maturityValues.map(
          (value) => MATURITY_AUTONOMY[normalizeToken(value)] ?? 0.5,
        ),
      )
    : 0.5;
  const autonomy = clamp(
    0.62 * kindAutonomy + 0.25 * formatAutonomy + 0.13 * maturityAutonomy,
    0.06,
    0.94,
  );

  return { timeCommitment, autonomy };
}

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function compareIds(first: string, second: string) {
  if (first === second) return 0;
  return first < second ? -1 : 1;
}

function finiteNonNegative(value: number | undefined, fallback: number) {
  return Number.isFinite(value) && (value ?? -1) >= 0 ? (value as number) : fallback;
}

function finitePositive(value: number | undefined, fallback: number) {
  return Number.isFinite(value) && (value ?? 0) > 0 ? (value as number) : fallback;
}

function resolvePadding(input: MapLayoutOptions["padding"]): MapLayoutPadding {
  if (typeof input === "number") {
    const value = finiteNonNegative(input, 0);
    return { top: value, right: value, bottom: value, left: value };
  }

  return {
    top: finiteNonNegative(input?.top, DEFAULT_MAP_LAYOUT_PADDING.top),
    right: finiteNonNegative(input?.right, DEFAULT_MAP_LAYOUT_PADDING.right),
    bottom: finiteNonNegative(input?.bottom, DEFAULT_MAP_LAYOUT_PADDING.bottom),
    left: finiteNonNegative(input?.left, DEFAULT_MAP_LAYOUT_PADDING.left),
  };
}

function resolvePlotRect(width: number, height: number, options: MapLayoutOptions): PlotRect {
  const requested = resolvePadding(options.padding);
  const horizontalScale = Math.min(
    1,
    (width * 0.75) / Math.max(requested.left + requested.right, FLOAT_EPSILON),
  );
  const verticalScale = Math.min(
    1,
    (height * 0.75) / Math.max(requested.top + requested.bottom, FLOAT_EPSILON),
  );
  const left = requested.left * horizontalScale;
  const rightPadding = requested.right * horizontalScale;
  const top = requested.top * verticalScale;
  const bottomPadding = requested.bottom * verticalScale;
  const right = width - rightPadding;
  const bottom = height - bottomPadding;

  return {
    top,
    right,
    bottom,
    left,
    width: right - left,
    height: bottom - top,
  };
}

function columnsInRow(rect: PlotRect, gap: number, row: number) {
  const firstX = rect.left + gap / 2 + (row % 2 === 1 ? gap / 2 : 0);
  const lastX = rect.right - gap / 2;
  if (firstX > lastX + FLOAT_EPSILON) return 0;
  return Math.floor((lastX - firstX + FLOAT_EPSILON) / gap) + 1;
}

function hexCapacity(rect: PlotRect, gap: number) {
  if (!(gap > 0) || rect.width + FLOAT_EPSILON < gap || rect.height + FLOAT_EPSILON < gap) {
    return 0;
  }
  const rowHeight = gap * SQRT_THREE_OVER_TWO;
  const firstY = rect.top + gap / 2;
  const lastY = rect.bottom - gap / 2;
  const rows = Math.floor((lastY - firstY + FLOAT_EPSILON) / rowHeight) + 1;
  let capacity = 0;
  for (let row = 0; row < rows; row += 1) capacity += columnsInRow(rect, gap, row);
  return capacity;
}

function largestFittingGap(
  rect: PlotRect,
  count: number,
  preferredGap: number,
  minimumGap: number,
) {
  if (hexCapacity(rect, preferredGap) >= count) return preferredGap;

  let lower = Math.min(minimumGap, preferredGap);
  let upper = preferredGap;
  if (hexCapacity(rect, lower) < count) {
    upper = lower;
    lower = Math.min(lower, rect.width, rect.height);
    while (hexCapacity(rect, lower) < count) lower /= 2;
  }

  for (let iteration = 0; iteration < 36; iteration += 1) {
    const candidate = (lower + upper) / 2;
    if (hexCapacity(rect, candidate) >= count) lower = candidate;
    else upper = candidate;
  }
  return lower;
}

function buildHexCells(rect: PlotRect, gap: number) {
  const cells: HexCell[] = [];
  const rowHeight = gap * SQRT_THREE_OVER_TWO;
  const firstY = rect.top + gap / 2;
  const lastY = rect.bottom - gap / 2;
  const rows = Math.floor((lastY - firstY + FLOAT_EPSILON) / rowHeight) + 1;

  for (let row = 0; row < rows; row += 1) {
    const y = firstY + row * rowHeight;
    const firstX = rect.left + gap / 2 + (row % 2 === 1 ? gap / 2 : 0);
    const columns = columnsInRow(rect, gap, row);
    for (let column = 0; column < columns; column += 1) {
      cells.push({ index: cells.length, x: firstX + column * gap, y });
    }
  }

  return cells;
}

function effortBandForCell(cell: HexCell, rect: PlotRect) {
  const normalizedX = clamp((cell.x - rect.left) / rect.width);
  return Math.min(2, Math.floor(normalizedX * 3));
}

function placementCost(point: TargetPoint, cell: HexCell, rect: PlotRect) {
  const xDistance = (cell.x - point.targetX) / rect.width;
  const yDistance = (cell.y - point.targetY) / rect.height;
  const bandDistance = Math.abs(effortBandForCell(cell, rect) - point.effortBand);
  const stableTieBreak = stableHash(`${point.competition.id}\u0000${cell.index}`) / 2 ** 32;
  return (
    xDistance * xDistance +
    yDistance * yDistance +
    bandDistance * 4 +
    stableTieBreak * 1e-10
  );
}

function addTargetDensity(points: TargetPoint[], radius: number) {
  const radiusSquared = radius * radius;
  for (let first = 0; first < points.length; first += 1) {
    let density = 0;
    for (let second = 0; second < points.length; second += 1) {
      if (first === second) continue;
      const xDistance = points[first].targetX - points[second].targetX;
      const yDistance = points[first].targetY - points[second].targetY;
      if (xDistance * xDistance + yDistance * yDistance <= radiusSquared) density += 1;
    }
    points[first].density = density;
  }
}

function improveAssignments(points: TargetPoint[], rect: PlotRect, passes: number) {
  for (let pass = 0; pass < passes; pass += 1) {
    let changed = false;
    for (let first = 0; first < points.length; first += 1) {
      for (let second = first + 1; second < points.length; second += 1) {
        const firstCell = points[first].cell;
        const secondCell = points[second].cell;
        if (!firstCell || !secondCell) continue;
        const current =
          placementCost(points[first], firstCell, rect) +
          placementCost(points[second], secondCell, rect);
        const swapped =
          placementCost(points[first], secondCell, rect) +
          placementCost(points[second], firstCell, rect);
        if (swapped + 1e-12 < current) {
          points[first].cell = secondCell;
          points[second].cell = firstCell;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
}

/**
 * Places map markers on unique cells of an adaptive hex grid. The output is
 * stable for the same records and dimensions and does not depend on input order.
 * Coordinates are pixels relative to the full plot box, measured from top-left.
 */
export function layoutMapMarkers(
  competitions: readonly Competition[],
  plotWidth: number,
  plotHeight: number,
  options: MapLayoutOptions = {},
): MapLayoutPosition[] {
  if (competitions.length === 0) return [];
  if (!Number.isFinite(plotWidth) || plotWidth <= 0) {
    throw new RangeError("plotWidth must be a positive finite number");
  }
  if (!Number.isFinite(plotHeight) || plotHeight <= 0) {
    throw new RangeError("plotHeight must be a positive finite number");
  }

  const ids = new Set<string>();
  for (const competition of competitions) {
    if (ids.has(competition.id)) throw new Error(`Duplicate competition id: ${competition.id}`);
    ids.add(competition.id);
  }

  const rect = resolvePlotRect(plotWidth, plotHeight, options);
  const preferredGap = finitePositive(options.preferredGap, MAP_LAYOUT_PREFERRED_GAP);
  const minimumGap = Math.max(
    FLOAT_EPSILON,
    Math.min(preferredGap, finitePositive(options.minimumGap, MAP_LAYOUT_MIN_GAP)),
  );
  const gap = largestFittingGap(rect, competitions.length, preferredGap, minimumGap);
  const cells = buildHexCells(rect, gap);
  const targets: TargetPoint[] = competitions.map((competition) => {
    const signals = deriveCompetitionMapSignals(competition);
    return {
      competition,
      density: 0,
      effortBand: normalizedEffort(competition) - 1,
      targetX: rect.left + signals.timeCommitment * rect.width,
      targetY: rect.top + (1 - signals.autonomy) * rect.height,
    };
  });

  addTargetDensity(targets, gap * 2.5);
  targets.sort((first, second) => {
    if (first.density !== second.density) return second.density - first.density;
    const hashDifference = stableHash(first.competition.id) - stableHash(second.competition.id);
    return hashDifference || compareIds(first.competition.id, second.competition.id);
  });

  const occupied = new Set<number>();
  for (const point of targets) {
    let bestCell: HexCell | undefined;
    let bestCost = Number.POSITIVE_INFINITY;
    for (const cell of cells) {
      if (occupied.has(cell.index)) continue;
      const cost = placementCost(point, cell, rect);
      if (cost < bestCost) {
        bestCell = cell;
        bestCost = cost;
      }
    }
    if (!bestCell) throw new Error("Map layout could not allocate a marker cell");
    point.cell = bestCell;
    occupied.add(bestCell.index);
  }

  const requestedPasses = finiteNonNegative(options.swapPasses, 4);
  improveAssignments(targets, rect, Math.min(10, Math.floor(requestedPasses)));

  const positionsById = new Map(
    targets.map((point) => {
      if (!point.cell) throw new Error("Map layout produced an unassigned marker");
      return [point.competition.id, { id: point.competition.id, x: point.cell.x, y: point.cell.y }];
    }),
  );

  return competitions.map((competition) => {
    const position = positionsById.get(competition.id);
    if (!position) throw new Error(`Missing map position for ${competition.id}`);
    return position;
  });
}
