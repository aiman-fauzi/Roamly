interface Station {
  name: string
  x: number
  y: number
  side: 'left' | 'right' | 'above'
}

interface DayLine {
  day: number
  path: string
  stroke: string
  fill: string
  badge: { x: number; y: number }
  stations: Station[]
}

const HOTEL = { x: 220, y: 270 }

const DAY_LINES: DayLine[] = [
  {
    day: 1,
    path: 'M220 270H150L90 330V462',
    stroke: 'stroke-line-rose',
    fill: 'fill-line-rose',
    badge: { x: 90, y: 484 },
    stations: [
      { name: 'Petaling Street', x: 150, y: 270, side: 'above' },
      { name: 'Central Market', x: 90, y: 340, side: 'right' },
      { name: 'Independence Square', x: 90, y: 408, side: 'right' },
    ],
  },
  {
    day: 2,
    path: 'M220 270V210L290 140V48',
    stroke: 'stroke-line-green',
    fill: 'fill-line-green',
    badge: { x: 290, y: 26 },
    stations: [
      { name: 'Kampung Baru', x: 220, y: 206, side: 'left' },
      { name: 'KLCC Park', x: 290, y: 140, side: 'right' },
      { name: 'Batu Caves', x: 290, y: 78, side: 'right' },
    ],
  },
  {
    day: 3,
    path: 'M220 270H290L340 320V462',
    stroke: 'stroke-line-blue',
    fill: 'fill-line-blue',
    badge: { x: 340, y: 484 },
    stations: [
      { name: 'Bukit Bintang', x: 290, y: 270, side: 'above' },
      { name: 'Alor Street', x: 340, y: 340, side: 'right' },
      { name: 'Pavilion', x: 340, y: 408, side: 'right' },
    ],
  },
]

function labelPosition({ x, y, side }: Station) {
  if (side === 'left') return { x: x - 18, y: y + 5, textAnchor: 'end' as const }
  if (side === 'above') return { x, y: y - 20, textAnchor: 'middle' as const }
  return { x: x + 18, y: y + 5, textAnchor: 'start' as const }
}

/** A trip drawn as a transit map: one line per day, every line meeting at the hotel. */
export function SampleRouteMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 510"
      className={className}
      role="img"
      aria-label="Sample three-day Kuala Lumpur trip drawn as a transit map. Day 1 visits Petaling Street, Central Market and Independence Square. Day 2 visits Kampung Baru, KLCC Park and Batu Caves. Day 3 visits Bukit Bintang, Alor Street and Pavilion. Every day starts at your hotel."
    >
      {DAY_LINES.map((line) => (
        <path
          key={line.day}
          d={line.path}
          pathLength={1}
          fill="none"
          strokeWidth="11"
          strokeLinejoin="round"
          className={`route-draw ${line.stroke}`}
        />
      ))}
      {DAY_LINES.map((line) => (
        <g key={line.day}>
          <rect
            x={line.badge.x - 33}
            y={line.badge.y - 16}
            width="66"
            height="32"
            rx="6"
            className={line.fill}
          />
          <text
            x={line.badge.x}
            y={line.badge.y + 6}
            textAnchor="middle"
            className="fill-white text-[16px] font-bold"
          >
            Day {line.day}
          </text>
          {line.stations.map((station) => (
            <g key={station.name}>
              <circle
                cx={station.x}
                cy={station.y}
                r="8"
                strokeWidth="4"
                className="fill-white stroke-primary-900"
              />
              <text {...labelPosition(station)} className="fill-primary-900 text-[16px] font-semibold">
                {station.name}
              </text>
            </g>
          ))}
        </g>
      ))}
      <circle
        cx={HOTEL.x}
        cy={HOTEL.y}
        r="17"
        strokeWidth="6"
        className="fill-sunrise-500 stroke-primary-900"
      />
      <text
        x={HOTEL.x}
        y={HOTEL.y + 42}
        textAnchor="middle"
        className="fill-primary-900 text-[18px] font-extrabold"
      >
        Your hotel
      </text>
    </svg>
  )
}
