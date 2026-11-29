import { bodyPresentation, presentation, type BodyStatusCategory, type StatusCategory } from '../status'

type SwatchProps = { category: StatusCategory; area?: false } | { category: BodyStatusCategory; area: true }

/** The colour of a Status category as the map draws it: a dot for a Station, a square for a body area. */
export default function StatusSwatch(props: SwatchProps) {
  const { color, opacity } = props.area ? bodyPresentation(props.category) : presentation(props.category)
  return (
    <span
      className={props.area ? 'status-swatch status-swatch-area' : 'status-swatch'}
      style={{ background: color, opacity }}
      aria-hidden="true"
    />
  )
}
