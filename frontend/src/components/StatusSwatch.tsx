import { presentation, type StatusCategory } from '../status'

/** The coloured dot of a Status category, as drawn on the map. */
export default function StatusSwatch({ category }: { category: StatusCategory }) {
  const { color, opacity } = presentation(category)
  return <span className="status-swatch" style={{ background: color, opacity }} aria-hidden="true" />
}
