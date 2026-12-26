/** A drawn cover for each subject, so courses can be told apart at a glance. */
const ART: Record<string, { bg: string; art: React.ReactNode }> = {
  math: {
    bg: '#3d35b8',
    art: (
      <>
        <path d="M0 24h200M0 48h200M0 72h200M40 0v96M80 0v96M120 0v96M160 0v96" stroke="#fff" opacity=".16" />
        <path d="M24 82Q100-42 176 82" fill="none" stroke="#f5b32f" strokeWidth="5" />
        <circle cx="100" cy="20" r="7" fill="#fff" />
      </>
    ),
  },
  eng: {
    bg: '#a8324f',
    art: (
      <>
        <path d="M22 28h96M22 44h130M22 60h112M22 76h70" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".55" />
        <circle cx="166" cy="34" r="20" fill="#ffd1dc" />
      </>
    ),
  },
  sci: {
    bg: '#0b6e70',
    art: (
      <g fill="none" stroke="#fff" strokeWidth="2.5">
        <ellipse cx="100" cy="48" rx="66" ry="22" />
        <ellipse cx="100" cy="48" rx="66" ry="22" transform="rotate(60 100 48)" />
        <ellipse cx="100" cy="48" rx="66" ry="22" transform="rotate(120 100 48)" />
        <circle cx="100" cy="48" r="10" fill="#f5b32f" stroke="none" />
      </g>
    ),
  },
  cs: {
    bg: '#17153a',
    art: (
      <>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect
            key={i}
            x={20 + i * 24}
            y={[52, 28, 60, 20, 44, 32, 56][i]}
            width="16"
            height="16"
            rx="4"
            fill={i % 3 ? '#8f86ff' : '#5fe0b7'}
          />
        ))}
        <path d="M20 84h160" stroke="#fff" strokeWidth="3" opacity=".3" />
      </>
    ),
  },
  his: {
    bg: '#8a4b12',
    art: (
      <g fill="#ffe2b8">
        {[34, 78, 122].map((x) => (
          <path key={x} d={`M${x} 96V52a22 22 0 0 1 44 0v44h-10V54a12 12 0 0 0-24 0v42Z`} />
        ))}
        <circle cx="178" cy="20" r="9" />
      </g>
    ),
  },
  art: {
    bg: '#6d2a8f',
    art: (
      <>
        <circle cx="70" cy="46" r="32" fill="#f5b32f" opacity=".9" />
        <rect x="88" y="30" width="52" height="52" rx="6" fill="#5fc9e0" opacity=".85" />
        <path d="m132 74 26-52 26 52Z" fill="#ff8fa3" opacity=".9" />
      </>
    ),
  },
}

export function SubjectCover({ subjectId, className }: { subjectId: string; className?: string }) {
  const { bg, art } = ART[subjectId] ?? ART.math!
  return (
    <svg aria-hidden viewBox="0 0 200 96" preserveAspectRatio="xMidYMid slice" className={className} style={{ background: bg }}>
      {art}
    </svg>
  )
}
