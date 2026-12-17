import { useId } from 'react'

type Paint = (name: string) => string

// Each cover is a small metal sculpture. The inscriptions and shapes are thematic,
// not measurements from the stories in preparation.
export function StoryArt({ slug }: { slug: string }) {
  const id = useId()
  const paint: Paint = (name) => `url(#${id}${name})`
  return (
    <svg className="story-art" aria-hidden="true" viewBox="0 0 240 200">
      <defs>
        <linearGradient id={id + 'wall'}>
          <stop stopColor="#0c1014" />
          <stop offset=".045" stopColor="currentColor" />
          <stop offset=".11" stopColor="#40515b" />
          <stop offset=".24" stopColor="currentColor" />
          <stop offset=".29" stopColor="#fff" />
          <stop offset=".38" stopColor="#55626a" />
          <stop offset=".55" stopColor="#12191c" />
          <stop offset=".76" stopColor="#172327" />
          <stop offset=".93" stopColor="currentColor" />
          <stop offset="1" stopColor="#313a41" />
        </linearGradient>
        <linearGradient id={id + 'edge'} x2=".65" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".23" stopColor="#fff" />
          <stop offset=".48" stopColor="currentColor" />
          <stop offset=".64" stopColor="#304047" />
          <stop offset=".86" stopColor="currentColor" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id={id + 'face'} x2=".84" y2=".74">
          <stop stopColor="currentColor" />
          <stop offset=".11" stopColor="#293b45" />
          <stop offset=".3" stopColor="#0b1116" />
          <stop offset=".52" stopColor="#475458" />
          <stop offset=".78" stopColor="#131b20" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
        <radialGradient id={id + 'glow'}>
          <stop stopColor="currentColor" stopOpacity=".43" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="147" rx="119" ry="52" fill={paint('glow')} />
      <ellipse cx="120" cy="153" rx="86" ry="23" fill="#0b1117" opacity=".85" />
      <g fill="none" stroke="currentColor">
        <ellipse cx="120" cy="153" rx="99" ry="29" opacity=".42" />
        <ellipse cx="120" cy="153" rx="110" ry="34" strokeDasharray="1.4 5" opacity=".72" />
      </g>
      <g className="story-art-object" strokeLinejoin="round">
        {slug === 'neft-i-tenge' && <Oil id={id} paint={paint} />}
        {slug === 'nacfond' && <Vault paint={paint} />}
        {slug === 'centr-i-periferiya' && <City paint={paint} />}
        {slug === 'neravenstvo' && <Scales paint={paint} />}
        {slug === 'instituty' && <Temple paint={paint} />}
      </g>
    </svg>
  )
}

function Oil({ id, paint }: { id: string; paint: Paint }) {
  return (
    <>
      <defs>
        <radialGradient id={id + 'oil'} cx=".44" cy=".44" r=".6">
          <stop stopColor="#24303a" />
          <stop offset=".5" stopColor="#070a0f" />
          <stop offset=".69" stopColor="#472412" />
          <stop offset=".84" stopColor="#c96c12" />
          <stop offset=".93" stopColor="#ffe797" />
          <stop offset="1" stopColor="#6b370e" />
        </radialGradient>
        <linearGradient id={id + 'silver'} x2=".98" y2=".6">
          <stop stopColor="#ffd597" />
          <stop offset=".3" stopColor="#597587" />
          <stop offset=".56" stopColor="#d4eaff" />
          <stop offset=".86" stopColor="#526579" />
          <stop offset="1" stopColor="#aee3ff" />
        </linearGradient>
      </defs>
      <path
        d="M93 16C87 44 44 78 44 108a49 49 0 0 0 98 0C142 78 105 46 93 16Z"
        fill={paint('oil')}
        stroke={paint('edge')}
        strokeWidth="1.7"
      />
      <path d="M90 36C79 59 48 84 53 111C58 68 84 68 90 36Z" fill="#fff5c6" />
      <path d="M91 58C70 80 59 95 62 111c9-31 19-22 29-53Z" fill="#fff" opacity=".53" />
      <ellipse cx="67" cy="120" rx="2" ry="5" fill="#fff4ca" />
      <g transform="translate(154 116) rotate(16) scale(.83 1)">
        <path d="M0-54H-12a54 54 0 0 0 0 108H0Z" fill={paint('face')} stroke={paint('silver')} />
        <path
          d="M-6-53A53 53 0 0 0-6 53"
          fill="none"
          stroke="#93afbf"
          strokeWidth="8"
          strokeDasharray="1 3"
        />
        <circle r="54" fill={paint('silver')} stroke="#dbf5ff" strokeWidth="2" />
        <circle r="48" fill="#131e27" stroke="#344455" strokeWidth="3" />
        <circle r="44" fill={paint('silver')} opacity=".34" />
        <circle r="43" fill="none" stroke="#d3eaff" strokeDasharray="1 4" />
        <path
          d="M-22-23H22M-22-11H22M0-11V27"
          fill="none"
          stroke="#0c1418"
          strokeWidth="8"
          transform="translate(-2 3)"
        />
        <path
          d="M-22-23H22M-22-11H22M0-11V27"
          fill="none"
          stroke={paint('silver')}
          strokeWidth="8"
        />
      </g>
    </>
  )
}

function Vault({ paint }: { paint: Paint }) {
  return (
    <g transform="translate(111 93) scale(.93 1)">
      <circle cx="20" r="73" fill={paint('face')} stroke="currentColor" />
      <circle cx="10" r="73" fill={paint('face')} stroke="#748187" />
      <path d="M65-44h24v26H65zm0 62h24v26H65z" fill={paint('wall')} stroke="#bdeadd" />
      <circle r="73" fill={paint('face')} stroke={paint('edge')} strokeWidth="3" />
      <circle r="65" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="1 4.1" />
      <circle r="57" fill="#071319" stroke={paint('edge')} strokeWidth="4" />
      <circle r="50" fill={paint('face')} />
      <circle r="49" fill={paint('glow')} />
      <g transform="translate(-6)">
        <circle r="33" fill="#121b20" stroke={paint('edge')} strokeWidth="5" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M-4-32H4L3 0H-3Z" fill={paint('wall')} stroke="#647977" />
            <circle cy="-33" r="6" fill={paint('edge')} stroke="#233a37" />
          </g>
        ))}
        <circle r="15" fill={paint('edge')} />
        <circle r="11" fill={paint('face')} stroke="#fff" strokeOpacity=".56" />
        <circle r="6" fill="currentColor" />
      </g>
    </g>
  )
}

function City({ paint }: { paint: Paint }) {
  // Buildings are ordered back to front on an isometric plinth.
  const blocks = [
    [60, 135, 28],
    [180, 135, 19],
    [90, 120, 47],
    [150, 120, 58],
    [120, 134, 91],
    [90, 149, 23],
    [150, 149, 27],
    [120, 164, 13],
  ]
  return (
    <>
      <path d="M29 131l91-45 91 45v6l-91 45-91-45Z" fill={paint('wall')} stroke="currentColor" />
      <path d="M29 131l91-45 91 45-91 45Z" fill={paint('face')} stroke="currentColor" />
      <path
        d="M120 38V20M51 89Q59 38 120 20Q181 38 189 89"
        fill="none"
        stroke="currentColor"
        strokeDasharray="2 4"
      />
      <circle cx="120" cy="20" r="16" fill={paint('glow')} />
      <circle cx="120" cy="20" r="3.5" fill="currentColor" stroke="#fff" />
      {blocks.map(([x, y, h]) => (
        <g key={x + '-' + y} transform={`translate(${x} ${y - h})`}>
          <path d={`M-14 0L0 7L14 0v${h}l-14 7-14-7Z`} fill="#0b1216" stroke="#607387" />
          <path d={`M-14 0L0 7v${h}l-14-7Z`} fill={paint('face')} stroke="currentColor" />
          <path d="M-14 0L0-7L14 0L0 7Z" fill={paint('edge')} stroke="#d7edff" />
          <path d="M-8 0L0-4L8 0L0 4Z" fill="#344956" />
          <path
            d={`M-5 9v${h - 7}m9 0v-${h - 7}m5-3v${h - 7}`}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeDasharray="2 4"
          />
        </g>
      ))}
    </>
  )
}

function Scales({ paint }: { paint: Paint }) {
  return (
    <>
      <path d="M82 151q38-13 76 0v9q-38 14-76 0Z" fill={paint('wall')} stroke="currentColor" />
      <ellipse cx="120" cy="151" rx="38" ry="8" fill={paint('face')} stroke="currentColor" />
      <path
        d="M106 149q10-12 8-34V39h12v76q-2 22 8 34q-14 6-28 0Z"
        fill={paint('wall')}
        stroke={paint('edge')}
      />
      <circle cx="120" cy="34" r="6" fill={paint('edge')} />
      <path
        d="M51 43L120 48L189 67L120 60Z"
        fill={paint('wall')}
        stroke={paint('edge')}
        strokeWidth="2"
      />
      <circle cx="120" cy="54" r="11" fill={paint('edge')} />
      <circle cx="120" cy="54" r="7" fill={paint('face')} />
      {[43, 67].map((y, i) => (
        <g key={y} transform={`translate(${i ? 189 : 51} ${y})`}>
          <path d="M-31 65L0 0L31 65" fill="none" stroke={paint('edge')} strokeWidth="2" />
          <path d="M-32 65Q0 95 32 65Z" fill={paint('wall')} stroke="currentColor" />
          <ellipse cy="65" rx="32" ry="5" fill={paint('face')} stroke="currentColor" />
          {Array.from({ length: i ? 4 : 1 }, (_, j) => (
            <g key={j} transform={`translate(0 ${57 - 7 * j})`}>
              <path d="M-17 0h34v6q-17 6-34 0Z" fill={paint('wall')} stroke="currentColor" />
              <ellipse rx="17" ry="3" fill={paint('edge')} />
            </g>
          ))}
          <path d="M0 0V70" stroke="#ffded5" strokeWidth="1.5" />
          <circle r="5.5" fill={paint('edge')} stroke="#fff" />
        </g>
      ))}
    </>
  )
}

function Temple({ paint }: { paint: Paint }) {
  return (
    <>
      <path d="M46 68H194V142H46Z" fill="#0d0c14" />
      <path
        d="M30 62L120 19L210 62V69H30Z"
        fill={paint('face')}
        stroke={paint('edge')}
        strokeWidth="3"
      />
      <path d="M53 58L120 27L187 58Z" fill="#191a24" stroke="currentColor" />
      <circle cx="120" cy="46" r="9" fill={paint('edge')} />
      <circle cx="120" cy="46" r="6" fill={paint('face')} />
      <path d="M39 69H201V78H39Z" fill={paint('wall')} stroke="currentColor" />
      {[56, 88, 120, 152, 184].map((x) => (
        <g key={x} transform={`translate(${x} 78)`}>
          <path
            d="M-12 0H12V6L8 10L10 55L13 59V64H-13V59L-10 55L-8 10L-12 6Z"
            fill={paint('wall')}
            stroke={paint('edge')}
          />
          <path d="M-11 6H11M-8 11H8M-11 55H11M-12 59H12" stroke="currentColor" />
          <path d="M-4 13V53M0 13V53M4 13V53" stroke="#15101c" opacity=".5" />
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={39 - i * 7}
          y={142 + i * 8}
          width={162 + i * 14}
          height="8"
          fill={paint('face')}
          stroke={paint('edge')}
        />
      ))}
    </>
  )
}
