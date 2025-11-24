import { Arrow, Direction, Point } from '../types';
import { DIR_OFFSETS, getOppositeDir, DIRECTIONS, COLORS } from '../constants';

// Helper to check bounds
const isValidPos = (p: Point, rows: number, cols: number) => {
  return p.r >= 0 && p.r < rows && p.c >= 0 && p.c < cols;
};

// Helper to check if a point is occupied by any arrow in the Set
const isOccupied = (p: Point, occupied: Set<string>) => {
  return occupied.has(`${p.r},${p.c}`);
};

export const generateLevel = (level: number): { arrows: Arrow[], rows: number, cols: number } => {
  // Difficulty Shifting: Level 2 → Old Level 10, Level 3 → 11, etc.
  const adjustedLevel = level === 1 ? 1 : Math.min(level + 8, 50);

  // Config
  let rows = 12;
  let cols = 9;
  let targetSnakes = 15;
  let minLen = 2;
  let maxLen = 5;
  let turnChance = 0.2;

  // Difficulty Tiers - MASSIVELY INCREASED
  if (adjustedLevel === 1) {
    // Tutorial
    rows = 12; cols = 9; targetSnakes = 15;
    maxLen = 5; turnChance = 0.2;
  } else if (adjustedLevel <= 10) {
    rows = 24; cols = 14;
    targetSnakes = 60 + Math.floor((adjustedLevel - 2) * 10);
    minLen = 5; maxLen = 20; turnChance = 0.6;
  } else if (adjustedLevel <= 20) {
    rows = 35; cols = 22;
    targetSnakes = 140 + (adjustedLevel - 11) * 15;
    minLen = 10; maxLen = 40; turnChance = 0.75;
  } else if (adjustedLevel <= 35) {
    rows = 45; cols = 28;
    targetSnakes = 275 + (adjustedLevel - 21) * 20;
    minLen = 20; maxLen = 60; turnChance = 0.6; // Lower turn chance for longer paths
  } else {
    // Gigantic - EXTREME DENSITY
    rows = 55; cols = 34;
    targetSnakes = 400 + (adjustedLevel - 36) * 25;
    minLen = 30; maxLen = 100; turnChance = 0.5; // Even lower to encourage long runs
  }

  // Cap target snakes - 75% density (Increased from 65%)
  const totalCells = rows * cols;
  targetSnakes = Math.min(targetSnakes, Math.floor(totalCells * 0.75));

  const arrows: Arrow[] = [];
  const occupied = new Set<string>();

  let attempts = 0;
  const maxAttempts = 20000;

  while (arrows.length < targetSnakes && attempts < maxAttempts) {
    attempts++;

    const head: Point = {
      r: Math.floor(Math.random() * rows),
      c: Math.floor(Math.random() * cols)
    };

    if (isOccupied(head, occupied)) continue;

    const exitDir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
    const growthDirStart = getOppositeDir(exitDir);

    // Retry generation for this specific snake if it's too short
    let bestSnake: { segments: Point[], len: number } | null = null;

    // Try to generate a snake starting here multiple times to find a long one
    for (let retry = 0; retry < 5; retry++) {
      const potentialSegments: Point[] = [head];
      let curr = head;
      let currGrowthDir = growthDirStart;
      let validBody = true;

      const targetLen = Math.floor(Math.random() * (maxLen - minLen + 1)) + minLen;

      for (let i = 1; i < targetLen; i++) {
        // Bias towards continuing straight for longer snakes
        if (Math.random() < turnChance) {
          const dirs = DIRECTIONS.filter(d => d !== currGrowthDir && d !== getOppositeDir(currGrowthDir));
          currGrowthDir = dirs[Math.floor(Math.random() * dirs.length)];
        }

        const next = {
          r: curr.r + DIR_OFFSETS[currGrowthDir].r,
          c: curr.c + DIR_OFFSETS[currGrowthDir].c
        };

        if (!isValidPos(next, rows, cols) || isOccupied(next, occupied)) {
          // If blocked, try to turn instead of giving up immediately
          const altDirs = DIRECTIONS.filter(d => d !== currGrowthDir && d !== getOppositeDir(currGrowthDir));
          let foundAlt = false;
          for (const altDir of altDirs) {
            const altNext = {
              r: curr.r + DIR_OFFSETS[altDir].r,
              c: curr.c + DIR_OFFSETS[altDir].c
            };
            if (isValidPos(altNext, rows, cols) && !isOccupied(altNext, occupied) && !potentialSegments.some(s => s.r === altNext.r && s.c === altNext.c)) {
              currGrowthDir = altDir;
              curr = altNext;
              potentialSegments.push(altNext);
              foundAlt = true;
              break;
            }
          }

          if (!foundAlt) {
            validBody = false; // Truly stuck
            break;
          }
        } else if (potentialSegments.some(s => s.r === next.r && s.c === next.c)) {
          validBody = false;
          break;
        } else {
          potentialSegments.push(next);
          curr = next;
        }
      }

      // Check if this attempt is valid and long enough
      if (potentialSegments.length >= minLen) {
        bestSnake = { segments: potentialSegments, len: potentialSegments.length };
        break; // Found a good one!
      } else if (potentialSegments.length > (bestSnake?.len || 0)) {
        // Keep the best one we found so far, even if it's short (fallback)
        bestSnake = { segments: potentialSegments, len: potentialSegments.length };
      }
    }

    if (!bestSnake || bestSnake.len < 2) continue; // Skip if we couldn't make anything decent

    const finalSegments = bestSnake.segments;

    // Check if the snake is immediately blocked by itself
    // The head is at finalSegments[0], and it moves in 'exitDir'
    const nextHead = {
      r: head.r + DIR_OFFSETS[exitDir].r,
      c: head.c + DIR_OFFSETS[exitDir].c
    };

    // We check if nextHead collides with any body segment EXCEPT the tail (which moves away)
    // If the snake is length 2, bodyPartsToCheck is just [head], which nextHead can't be.
    // If length > 2, we check segments[0] to segments[length-2].
    const bodyPartsToCheck = finalSegments.slice(0, -1);
    if (bodyPartsToCheck.some(p => p.r === nextHead.r && p.c === nextHead.c)) {
      continue; // Immediate self-collision, skip this snake
    }

    // Double check overlap with existing arrows (head-to-head collision check)
    let blocksExisting = false;
    const newSnakeCells = new Set(finalSegments.map(p => `${p.r},${p.c}`));

    for (const existing of arrows) {
      let p = { ...existing.segments[0] };
      const dir = existing.direction;
      const dOffset = DIR_OFFSETS[dir];

      let blocked = false;

      while (true) {
        p = { r: p.r + dOffset.r, c: p.c + dOffset.c };
        if (!isValidPos(p, rows, cols)) break;

        if (newSnakeCells.has(`${p.r},${p.c}`)) {
          blocked = true;
          break;
        }
      }

      if (blocked) {
        blocksExisting = true;
        break;
      }
    }

    if (blocksExisting) continue;

    finalSegments.forEach(p => occupied.add(`${p.r},${p.c}`));
    arrows.push({
      id: `arrow-${level}-${arrows.length}`,
      segments: finalSegments,
      direction: exitDir,
      state: 'idle',
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      length: finalSegments.length
    });
  }

  return { arrows, rows, cols };
};