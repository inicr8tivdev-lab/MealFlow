/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface QRCodeProps {
  value: string;
  size?: number;
}

export default function QRCode({ value, size = 180 }: QRCodeProps) {
  // Deterministic hash of string to generate realistic QR density grid
  const getHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  };

  const seed = getHash(value);
  const gridSize = 21; // 21x21 standard QR grid size

  // Helper to check if a cell is part of standard QR alignment anchors
  const isAnchor = (r: number, c: number) => {
    // Top-left corner
    if (r < 7 && c < 7) return true;
    // Top-right corner
    if (r < 7 && c >= gridSize - 7) return true;
    // Bottom-left corner
    if (r >= gridSize - 7 && c < 7) return true;
    return false;
  };

  const isAnchorFilled = (r: number, c: number) => {
    // Outer border of anchors or inner center
    const checkLocal = (row: number, col: number) => {
      const isBorder = row === 0 || row === 6 || col === 0 || col === 6;
      const isInnerCenter = row >= 2 && row <= 4 && col >= 2 && col <= 4;
      return isBorder || isInnerCenter;
    };

    if (r < 7 && c < 7) return checkLocal(r, c);
    if (r < 7 && c >= gridSize - 7) return checkLocal(r, c - (gridSize - 7));
    if (r >= gridSize - 7 && c < 7) return checkLocal(r - (gridSize - 7), c);
    return false;
  };

  // Generate grid cells
  const cells: boolean[] = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isAnchor(r, c)) {
        cells.push(isAnchorFilled(r, c));
      } else {
        // High quality pseudo-random fill based on deterministic hashing
        const pseudorandomValue = Math.sin(seed + r * 12.9898 + c * 78.233) * 43758.5453;
        cells.push((pseudorandomValue - Math.floor(pseudorandomValue)) > 0.48);
      }
    }
  }

  const cellSize = size / gridSize;

  return (
    <div className="flex flex-col items-center justify-center bg-white p-4 rounded-2xl shadow-sm border border-neutral-100">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto select-none rounded-lg">
        {/* Draw Cells */}
        {cells.map((filled, idx) => {
          if (!filled) return null;
          const r = Math.floor(idx / gridSize);
          const c = idx % gridSize;
          const x = c * cellSize;
          const y = r * cellSize;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={cellSize + 0.5} // slightly wider to avoid hairline SVG rendering gaps
              height={cellSize + 0.5}
              fill="#171717"
            />
          );
        })}
      </svg>
      {/* Code Text */}
      <span className="mt-3 text-[10px] font-mono font-medium text-neutral-400 tracking-wider">
        ID: {value.substring(0, 16).toUpperCase()}
      </span>
    </div>
  );
}
