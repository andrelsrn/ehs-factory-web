interface LogoProps {
  className?: string
}

/** Marca Orbis: escudo com cruz clínica, anel de órbita e arco verde. Cores adaptam ao tema. */
export function OrbisMark({ className = 'h-8 w-8' }: LogoProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} role="img" aria-label="Orbis">
      <path
        d="M24 9.5 36 14v9.2c0 7.6-5.6 12.4-12 15.3-6.4-2.9-12-7.7-12-15.3V14z"
        strokeWidth="2.4"
        strokeLinejoin="round"
        style={{ stroke: 'var(--logo-ring)' }}
      />
      <path d="M21.5 17h5v4.5H31v5h-4.5V31h-5v-4.5H17v-5h4.5z" fill="#38BDF8" />
      <path d="M7.5 29A17.5 17.5 0 0 1 14 8.5" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: 'var(--logo-ring)' }} />
      <path d="M40.5 15A17.5 17.5 0 0 1 20 42" stroke="#10B981" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  )
}

export function OrbisLogo({ className = '' }: LogoProps) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <OrbisMark />
      <span className="text-xl font-bold tracking-tight text-main">Orbis</span>
    </span>
  )
}
