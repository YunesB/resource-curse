import { useId } from 'react'

export function Barrel() {
  const id = useId()
  const paint = (name: string) => `url(#${id}${name})`

  return (
    <svg aria-hidden width="100%" height="100%" viewBox="0 0 160 200">
      <defs>
        <linearGradient id={id + 'steel'}>
          <stop stopColor="#ffc875" />
          <stop offset=".025" stopColor="#6f4d2b" />
          <stop offset=".07" stopColor="#16181c" />
          <stop offset=".135" stopColor="#353e46" />
          <stop offset=".187" stopColor="#81919b" />
          <stop offset=".21" stopColor="#a3b2ba" />
          <stop offset=".225" stopColor="#56646e" />
          <stop offset=".345" stopColor="#323c45" />
          <stop offset=".53" stopColor="#171f27" />
          <stop offset=".72" stopColor="#080d13" />
          <stop offset=".84" stopColor="#19191a" />
          <stop offset=".917" stopColor="#875124" />
          <stop offset=".94" stopColor="#d78b40" />
          <stop offset=".963" stopColor="#422614" />
          <stop offset="1" stopColor="#f7a54f" />
        </linearGradient>
        <linearGradient id={id + 'brass'}>
          <stop stopColor="#ffd688" />
          <stop offset=".055" stopColor="#8c4922" />
          <stop offset=".145" stopColor="#ed9d40" />
          <stop offset=".22" stopColor="#fff7ce" />
          <stop offset=".31" stopColor="#ffd688" />
          <stop offset=".5" stopColor="#c7792d" />
          <stop offset=".73" stopColor="#744021" />
          <stop offset=".9" stopColor="#ffe8a2" />
          <stop offset=".975" stopColor="#b96520" />
          <stop offset="1" stopColor="#ffe8a2" />
        </linearGradient>
        <linearGradient id={id + 'lid'} x2=".88" y2=".32">
          <stop stopColor="#10141b" />
          <stop offset=".27" stopColor="#3c4851" />
          <stop offset=".46" stopColor="#89969c" />
          <stop offset=".58" stopColor="#34404c" />
          <stop offset=".9" stopColor="#12181e" />
          <stop offset="1" stopColor="#925320" />
        </linearGradient>
        <radialGradient id={id + 'gold'} cx=".25" cy=".35" r=".8">
          <stop stopColor="#fff4bc" />
          <stop offset=".44" stopColor="#ffca67" />
          <stop offset=".82" stopColor="#df8628" />
          <stop offset="1" stopColor="#ffdc88" />
        </radialGradient>
        <g id={id + 'rim'}>
          <path d="M10 0a70 18 0 0 0 140 0v6a70 18 0 0 1-140 0Z" fill={paint('brass')} />
          <path
            d="M10 4a70 18 0 0 0 140 0"
            stroke="#3f1f10"
            strokeWidth="2.5"
            opacity=".65"
            fill="none"
          />
          <path d="M10 0a70 18 0 0 0 140 0" stroke={paint('brass')} strokeWidth="2.5" fill="none" />
          <path d="M10 0a70 18 0 0 0 140 0" stroke="#fff3cd" strokeOpacity=".82" fill="none" />
        </g>
        <g id={id + 'plug'}>
          <ellipse cy="1" rx="11" ry="3.6" fill="#0a0f14" />
          <path d="M-10 0V-3H10V0a10 3 0 0 1-20 0" fill={paint('steel')} />
          <ellipse cy="-3" rx="10" ry="3" fill={paint('lid')} stroke="#ffda96" />
          <path d="M-6-3H6" stroke="#101416" strokeWidth="1.8" />
        </g>
      </defs>

      <path d="M13 22H147V174a67 18 0 0 1-134 0Z" fill={paint('steel')} />
      <path
        d="M13 29a67 18 0 0 0 134 0M13 168a67 18 0 0 0 134 0"
        fill="none"
        stroke="#ffdfac"
        strokeOpacity=".35"
      />
      {[22, 64, 127].map((y) => (
        <path
          key={y}
          transform={`translate(0 ${y})`}
          d="M13 4a67 18 0 0 0 134 0v9a67 18 0 0 1-134 0Z"
          fill="#03070c"
          opacity=".58"
        />
      ))}
      {[64, 127, 172].map((y) => (
        <use key={y} href={'#' + id + 'rim'} y={y} />
      ))}

      <ellipse
        cx="80"
        cy="22"
        rx="70"
        ry="18"
        fill={paint('brass')}
        stroke={paint('brass')}
        strokeWidth="2.5"
      />
      <ellipse cx="80" cy="22" rx="66" ry="16" fill="#080e14" />
      <ellipse cx="80" cy="24" rx="64" ry="14" fill={paint('lid')} />
      <ellipse cx="80" cy="24" rx="58" ry="11.5" fill="none" stroke="#a2afb7" strokeOpacity=".55" />
      <use href={'#' + id + 'plug'} x="46" y="26" />
      <use href={'#' + id + 'plug'} transform="translate(114 20) scale(.65)" />
      <use href={'#' + id + 'rim'} y="22" />

      <path
        d="M80 97C76 107 65 114 65 124a15 15 0 0 0 30 0C95 114 84 107 80 97Z"
        fill={paint('gold')}
        stroke="#ffdb8c"
      />
      <path d="M69 121Q69 131 79 136Q66 134 69 121" fill="#fff5c8" />
    </svg>
  )
}
