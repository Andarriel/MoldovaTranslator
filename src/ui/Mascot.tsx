import type { JSX } from 'react';

const FLAG = { columns: 10, rows: 6, columnsPerWave: 3 };

/** The dark squares of a chequered flag that hangs a little lower the further it is from the pole. */
const flagSquares = Array.from({ length: FLAG.columns * FLAG.rows }, (_, index) => ({
  x: index % FLAG.columns,
  y: Math.floor(index / FLAG.columns),
}))
  .filter(({ x, y }) => (x + y) % 2 === 0)
  .map(({ x, y }) => `M${18 + x} ${1 + y + Math.floor(x / FLAG.columnsPerWave)}h1v1h-1z`)
  .join('');

/** Claude's mascot waving a flag, drawn in squares. Styles make it dance. */
export const Mascot = (): JSX.Element => (
  <svg className="mascot" viewBox="0 0 28 29" shapeRendering="crispEdges" aria-hidden="true">
    {/* Mirrored: the free hand points to what it says. */}
    <g fill="#d97757" transform="matrix(-1 0 0 1 28 0)">
      <path className="mascot-legs" d="M5 25h2v4H5zM9 25h2v4H9zM14 25h2v4h-2zM18 25h2v4h-2z" />
      <path className="mascot-legs other" d="M5 25h2v2H5zM9 25h2v2H9zM14 25h2v2h-2zM18 25h2v2h-2zM6 27h2v2H6zM10 27h2v2h-2zM15 27h2v2h-2zM19 27h2v2h-2z" />
      <g className="mascot-body">
        <path d="M17 1h1v10h-1z" fill="#1f1410" />
        <g className="mascot-flag">
          <path d="M18 1h3v6h-3zM21 2h3v6h-3zM24 3h3v6h-3zM27 4h1v6h-1z" fill="#fff" />
          <path d={flagSquares} fill="#1f1410" />
        </g>
        <path d="M4 13h16v12H4zM0 18h4v4H0zM16 10h4v3h-4z" />
        <path d="M6 15h2v1H6zM5 16h1v1H5zM8 16h1v1H8zM16 15h2v1h-2zM15 16h1v1h-1zM18 16h1v1h-1z" fill="#1f1410" />
      </g>
    </g>
  </svg>
);
