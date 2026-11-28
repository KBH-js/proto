import { describe, it, expect } from 'vitest';
import {
  clampSize,
  clampPosition,
  getSnapRect,
  detectSnapZone,
  computeCoveredRatio,
  computeWindowVisibility,
  type Viewport,
} from './windowGeometry';
import {
  DEFAULT_MIN_SIZE,
  TASKBAR_HEIGHT,
  TITLEBAR_HEIGHT,
} from '../types/window.types';

// A representative viewport; workarea height = 800 - 52 = 748.
const VP: Viewport = { width: 1000, height: 800 };
const WORK_H = VP.height - TASKBAR_HEIGHT; // 748

describe('clampSize', () => {
  it('floors below the minimum size', () => {
    expect(clampSize({ w: 50, h: 50 }, VP)).toEqual(DEFAULT_MIN_SIZE);
  });

  it('caps to the work area', () => {
    expect(clampSize({ w: 5000, h: 5000 }, VP)).toEqual({ w: 1000, h: WORK_H });
  });

  it('passes a size that already fits through unchanged', () => {
    expect(clampSize({ w: 400, h: 300 }, VP)).toEqual({ w: 400, h: 300 });
  });
});

describe('clampPosition', () => {
  const size = { w: 400, h: 300 };

  it('clamps negative coordinates to the top-left', () => {
    expect(clampPosition({ x: -50, y: -50 }, size, VP)).toEqual({ x: 0, y: 0 });
  });

  it('keeps the titlebar reachable above the taskbar', () => {
    const maxY = VP.height - TASKBAR_HEIGHT - TITLEBAR_HEIGHT; // 712
    expect(clampPosition({ x: 5000, y: 5000 }, size, VP)).toEqual({
      x: VP.width - size.w, // 600
      y: maxY,
    });
  });

  it('passes an on-screen position through unchanged', () => {
    expect(clampPosition({ x: 100, y: 100 }, size, VP)).toEqual({ x: 100, y: 100 });
  });
});

describe('getSnapRect', () => {
  it("'top' fills the whole work area (maximize)", () => {
    expect(getSnapRect('top', VP)).toEqual({
      position: { x: 0, y: 0 },
      size: { w: 1000, h: WORK_H },
    });
  });

  it('halves the work area for left/right', () => {
    expect(getSnapRect('left', VP)).toEqual({
      position: { x: 0, y: 0 },
      size: { w: 500, h: WORK_H },
    });
    expect(getSnapRect('right', VP)).toEqual({
      position: { x: 500, y: 0 },
      size: { w: 500, h: WORK_H },
    });
  });

  it('quarters the work area for corners', () => {
    const halfH = Math.floor(WORK_H / 2); // 374
    expect(getSnapRect('top-left', VP)).toEqual({
      position: { x: 0, y: 0 },
      size: { w: 500, h: halfH },
    });
    expect(getSnapRect('bottom-right', VP)).toEqual({
      position: { x: 500, y: WORK_H - halfH },
      size: { w: 500, h: halfH },
    });
  });
});

describe('detectSnapZone', () => {
  it('returns null away from every edge', () => {
    expect(detectSnapZone(500, 400, VP)).toBeNull();
  });

  it('arms plain left/right on a mid-height edge', () => {
    expect(detectSnapZone(5, 400, VP)).toBe('left');
    expect(detectSnapZone(995, 400, VP)).toBe('right');
  });

  it('prefers a corner zone near screen corners', () => {
    expect(detectSnapZone(5, 50, VP)).toBe('top-left');
    expect(detectSnapZone(5, 700, VP)).toBe('bottom-left');
    expect(detectSnapZone(995, 50, VP)).toBe('top-right');
  });

  it("arms 'top' on the top edge away from corners", () => {
    expect(detectSnapZone(500, 5, VP)).toBe('top');
  });

  it('never snaps the bottom (taskbar) edge', () => {
    expect(detectSnapZone(500, VP.height - 1, VP)).toBeNull();
  });

  it('resolves coordinates dragged just outside the viewport', () => {
    expect(detectSnapZone(-5, 50, VP)).toBe('top-left');
  });
});

describe('computeCoveredRatio', () => {
  const target = { x: 100, y: 100, w: 400, h: 300 };

  it('returns 0 with no overlapping occluders', () => {
    expect(computeCoveredRatio(target, [])).toBe(0);
    expect(computeCoveredRatio(target, [{ x: 600, y: 100, w: 200, h: 200 }])).toBe(0);
  });

  it('returns 1 when covered by a single enclosing window', () => {
    expect(computeCoveredRatio(target, [{ x: 0, y: 0, w: 1000, h: 800 }])).toBe(1);
  });

  it('computes exact union coverage across overlapping occluders without double-counting', () => {
    // Left half + overlapping middle/right half together cover 100% of target
    const left = { x: 100, y: 100, w: 250, h: 300 };
    const right = { x: 250, y: 100, w: 250, h: 300 };
    expect(computeCoveredRatio(target, [left, right])).toBeCloseTo(1, 5);

    // Partial cover: 200x300 = 50% of 400x300
    expect(computeCoveredRatio(target, [{ x: 100, y: 100, w: 200, h: 300 }])).toBeCloseTo(0.5, 5);
  });
});

describe('computeWindowVisibility', () => {
  it('marks minimized windows as minimized and ignores them as occluders', () => {
    const result = computeWindowVisibility([
      {
        componentType: 'network',
        position: { x: 100, y: 100 },
        size: { w: 600, h: 400 },
        zIndex: 100,
        isMinimized: false,
      },
      {
        componentType: 'compute',
        position: { x: 0, y: 0 },
        size: { w: 1000, h: 800 },
        zIndex: 101,
        isMinimized: true,
      },
    ]);

    expect(result.network).toEqual({ visible: true, reason: 'visible' });
    expect(result.compute).toEqual({ visible: false, reason: 'minimized' });
  });

  it('marks a lower window as occluded when covered >= 85% by higher windows', () => {
    // Cascaded identical window shifted by 30px covers >90% of a 900x600 window
    const result = computeWindowVisibility([
      {
        componentType: 'network',
        position: { x: 100, y: 50 },
        size: { w: 900, h: 600 },
        zIndex: 100,
        isMinimized: false,
      },
      {
        componentType: 'compute',
        position: { x: 130, y: 80 },
        size: { w: 900, h: 600 },
        zIndex: 101,
        isMinimized: false,
      },
    ]);

    expect(result.network).toEqual({ visible: false, reason: 'occluded' });
    expect(result.compute).toEqual({ visible: true, reason: 'visible' });
  });

  it('keeps side-by-side windows both visible', () => {
    const result = computeWindowVisibility([
      {
        componentType: 'network',
        position: { x: 0, y: 0 },
        size: { w: 500, h: 700 },
        zIndex: 100,
        isMinimized: false,
      },
      {
        componentType: 'compute',
        position: { x: 500, y: 0 },
        size: { w: 500, h: 700 },
        zIndex: 101,
        isMinimized: false,
      },
    ]);

    expect(result.network).toEqual({ visible: true, reason: 'visible' });
    expect(result.compute).toEqual({ visible: true, reason: 'visible' });
  });

  it('marks every window as background when document is hidden', () => {
    const result = computeWindowVisibility(
      [
        {
          componentType: 'network',
          position: { x: 0, y: 0 },
          size: { w: 500, h: 500 },
          zIndex: 100,
          isMinimized: false,
        },
      ],
      true,
    );

    expect(result.network).toEqual({ visible: false, reason: 'background' });
  });
});
