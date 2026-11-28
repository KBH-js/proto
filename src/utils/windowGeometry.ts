import {
  Position,
  Size,
  SnapZone,
  WindowState,
  DEFAULT_MIN_SIZE,
  TASKBAR_HEIGHT,
  TITLEBAR_HEIGHT,
  SNAP_EDGE_THRESHOLD,
  SNAP_CORNER_SIZE,
} from '../types/window.types';

export interface Viewport {
  width: number;
  height: number;
}

export const getViewport = (): Viewport => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

/** Height of the desktop area above the taskbar */
export const getWorkAreaHeight = (viewport: Viewport): number =>
  viewport.height - TASKBAR_HEIGHT;

/**
 * Clamp a window size to fit the work area (and never below the minimum)
 */
export function clampSize(size: Size, viewport: Viewport): Size {
  const maxW = Math.max(DEFAULT_MIN_SIZE.w, viewport.width);
  const maxH = Math.max(DEFAULT_MIN_SIZE.h, getWorkAreaHeight(viewport));
  return {
    w: Math.min(Math.max(size.w, DEFAULT_MIN_SIZE.w), maxW),
    h: Math.min(Math.max(size.h, DEFAULT_MIN_SIZE.h), maxH),
  };
}

/**
 * Clamp a window position so it stays on screen and its titlebar
 * never disappears behind the taskbar.
 */
export function clampPosition(position: Position, size: Size, viewport: Viewport): Position {
  const maxX = Math.max(0, viewport.width - size.w);
  const maxY = Math.max(0, viewport.height - TASKBAR_HEIGHT - TITLEBAR_HEIGHT);
  return {
    x: Math.min(Math.max(position.x, 0), maxX),
    y: Math.min(Math.max(position.y, 0), maxY),
  };
}

/**
 * Target rect for a snap zone: halves for left/right, quarters for
 * corners, the full work area for 'top' (maximize).
 */
export function getSnapRect(
  zone: SnapZone,
  viewport: Viewport,
): { position: Position; size: Size } {
  const workH = getWorkAreaHeight(viewport);
  const halfW = Math.floor(viewport.width / 2);
  const halfH = Math.floor(workH / 2);
  const rightX = viewport.width - halfW;
  const bottomY = workH - halfH;

  const rect = (() => {
    switch (zone) {
      case 'top':
        return { position: { x: 0, y: 0 }, size: { w: viewport.width, h: workH } };
      case 'left':
        return { position: { x: 0, y: 0 }, size: { w: halfW, h: workH } };
      case 'right':
        return { position: { x: rightX, y: 0 }, size: { w: halfW, h: workH } };
      case 'top-left':
        return { position: { x: 0, y: 0 }, size: { w: halfW, h: halfH } };
      case 'top-right':
        return { position: { x: rightX, y: 0 }, size: { w: halfW, h: halfH } };
      case 'bottom-left':
        return { position: { x: 0, y: bottomY }, size: { w: halfW, h: halfH } };
      case 'bottom-right':
        return { position: { x: rightX, y: bottomY }, size: { w: halfW, h: halfH } };
    }
  })();

  return { position: rect.position, size: clampSize(rect.size, viewport) };
}

/**
 * Map a pointer location to the snap zone it arms, or null when the
 * pointer is away from the edges. Corner zones win over the top edge,
 * which wins over plain left/right. The bottom edge is the taskbar and
 * never snaps. Coordinates outside the viewport (pointer dragged past
 * the window edge) still resolve to their nearest zone.
 */
export function detectSnapZone(px: number, py: number, viewport: Viewport): SnapZone | null {
  const workH = getWorkAreaHeight(viewport);
  const nearLeft = px <= SNAP_EDGE_THRESHOLD;
  const nearRight = px >= viewport.width - SNAP_EDGE_THRESHOLD;
  const nearTop = py <= SNAP_EDGE_THRESHOLD;

  if (nearLeft || nearRight) {
    const side = nearLeft ? 'left' : 'right';
    if (py <= SNAP_CORNER_SIZE) return `top-${side}`;
    if (py >= workH - SNAP_CORNER_SIZE) return `bottom-${side}`;
    return side;
  }
  if (nearTop) return 'top';
  return null;
}

/** Covered area fraction above which a window is treated as occluded by overlays. */
export const OCCLUSION_THRESHOLD = 0.85;

export interface WindowRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type WindowVisibilityReason = 'visible' | 'minimized' | 'occluded' | 'background';

export interface AppVisibilityState {
  visible: boolean;
  reason: WindowVisibilityReason;
}

/**
 * Exact fraction (0..1) of `target`'s area covered by the union of `occluders`.
 * Uses X-coordinate sweep so overlapping higher windows are never double-counted.
 */
export function computeCoveredRatio(target: WindowRect, occluders: WindowRect[]): number {
  const area = target.w * target.h;
  if (area <= 0 || occluders.length === 0) return 0;

  const tx1 = target.x;
  const ty1 = target.y;
  const tx2 = target.x + target.w;
  const ty2 = target.y + target.h;

  const clipped: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const xs = new Set<number>();
  for (const occ of occluders) {
    const x1 = Math.max(tx1, occ.x);
    const y1 = Math.max(ty1, occ.y);
    const x2 = Math.min(tx2, occ.x + occ.w);
    const y2 = Math.min(ty2, occ.y + occ.h);
    if (x2 > x1 && y2 > y1) {
      clipped.push({ x1, y1, x2, y2 });
      xs.add(x1);
      xs.add(x2);
    }
  }
  if (clipped.length === 0) return 0;

  const sortedX = Array.from(xs).sort((a, b) => a - b);
  let coveredArea = 0;

  for (let i = 0; i < sortedX.length - 1; i++) {
    const segX1 = sortedX[i];
    const segX2 = sortedX[i + 1];
    const segW = segX2 - segX1;
    if (segW <= 0) continue;

    const intervals: Array<[number, number]> = [];
    for (const r of clipped) {
      if (r.x1 <= segX1 && r.x2 >= segX2) {
        intervals.push([r.y1, r.y2]);
      }
    }
    if (intervals.length === 0) continue;

    intervals.sort((a, b) => a[0] - b[0]);
    let curStart = intervals[0][0];
    let curEnd = intervals[0][1];
    let coveredH = 0;
    for (let j = 1; j < intervals.length; j++) {
      const [s, e] = intervals[j];
      if (s <= curEnd) {
        curEnd = Math.max(curEnd, e);
      } else {
        coveredH += curEnd - curStart;
        curStart = s;
        curEnd = e;
      }
    }
    coveredH += curEnd - curStart;
    coveredArea += segW * coveredH;
  }

  return Math.min(1, coveredArea / area);
}

/**
 * Compute per-app visibility across all open windows in the shell.
 * Priority: documentHidden ('background') > isMinimized ('minimized') >
 * coverage by higher-zIndex windows >= OCCLUSION_THRESHOLD ('occluded') > 'visible'.
 */
export function computeWindowVisibility(
  windows: Array<Pick<WindowState, 'componentType' | 'position' | 'size' | 'zIndex' | 'isMinimized'>>,
  documentHidden = false,
): Record<string, AppVisibilityState> {
  const result: Record<string, AppVisibilityState> = {};

  for (const win of windows) {
    if (documentHidden) {
      result[win.componentType] = { visible: false, reason: 'background' };
      continue;
    }
    if (win.isMinimized) {
      result[win.componentType] = { visible: false, reason: 'minimized' };
      continue;
    }
    const occluders: WindowRect[] = windows
      .filter((other) => other.zIndex > win.zIndex && !other.isMinimized)
      .map((other) => ({
        x: other.position.x,
        y: other.position.y,
        w: other.size.w,
        h: other.size.h,
      }));
    const ratio = computeCoveredRatio(
      { x: win.position.x, y: win.position.y, w: win.size.w, h: win.size.h },
      occluders,
    );
    result[win.componentType] =
      ratio >= OCCLUSION_THRESHOLD
        ? { visible: false, reason: 'occluded' }
        : { visible: true, reason: 'visible' };
  }

  return result;
}
