import type { Attribution } from '../data/contract'

export default function SiteFooter({ attributions }: { attributions: Attribution[] }) {
  return (
    <footer className="site-footer">
      <span>Sources :</span>
      <ul>
        {attributions.map((attribution) => (
          <li key={attribution.label}>
            {attribution.url ? (
              <a href={attribution.url} target="_blank" rel="noreferrer">
                {attribution.label}
              </a>
            ) : (
              attribution.label
            )}
            {attribution.licence && <> ({attribution.licence})</>}
          </li>
        ))}
      </ul>
    </footer>
  )
}
