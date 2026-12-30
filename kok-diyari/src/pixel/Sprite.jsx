import { ink, sprites } from './sprites.js'

export default function Sprite({ name, size = 3, className = '', label }) {
  const rows = sprites[name]
  const w = rows[0].length, h = rows.length
  return (
    <svg className={`shrink-0 ${className}`} width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {rows.flatMap((row, y) => [...row].map((c, x) => ink[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={ink[c]} />))}
    </svg>
  )
}
