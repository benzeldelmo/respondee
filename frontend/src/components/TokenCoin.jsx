import { useId } from 'react'

// Respondee's token: a yellow coin with a raised rim and the wordmark's "r".
export default function TokenCoin({ size = 48, className = '', title }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={`token-coin ${className}`} width={size} height={size} viewBox="0 0 64 64" role={title ? 'img' : 'presentation'} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`f${id}`} cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#FFF4A8" />
          <stop offset="0.55" stopColor="#FFE45C" />
          <stop offset="1" stopColor="#F2C21B" />
        </radialGradient>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7D23A" />
          <stop offset="1" stopColor="#C99A00" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="34" r="29" fill="#B98C00" />
      <circle cx="32" cy="32" r="29" fill={`url(#r${id})`} />
      <circle cx="32" cy="32" r="23.5" fill={`url(#f${id})`} />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#C99A00" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M26 42.5V24.2h5.2v3.3c1.3-2.4 3.4-3.7 6.3-3.7h1.1v5.2h-1.5c-3.8 0-5.8 2-5.8 6.1v7.4z" fill="#3D3200" />
      <ellipse cx="23" cy="20" rx="7" ry="3.2" fill="#fff" opacity="0.45" transform="rotate(-28 23 20)" />
    </svg>
  )
}
