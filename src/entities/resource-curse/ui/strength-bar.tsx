import { formatSigned } from '@/shared/lib/format'
import { RULE, STRENGTH_WORD, formatReason, pairYears, type Link } from '../model/data'
import './strength-bar.css'

/** The length is |r|. Preserve the sign and the sample years alongside every bar. */
export function StrengthBar({ link, precision = 3 }: { link: Link; precision?: number }) {
  if (link.r === null) return <span>{formatReason(link)}</span>
  return (
    <span className="strength-bar" data-strength={link.strength}>
      <span>{pairYears(link)}</span>
      <span className="strength-track" aria-hidden>
        <i style={{ width: link.magnitude * 100 + '%' }} />
        {[RULE.moderate, RULE.strong].map((t) => (
          <em key={t} style={{ left: t * 100 + '%' }} />
        ))}
      </span>
      <b>{formatSigned(link.r, precision)}</b>
      <span>{STRENGTH_WORD[link.strength]}</span>
    </span>
  )
}
