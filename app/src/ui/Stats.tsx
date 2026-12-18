import './Stats.css'

interface Props {
  stats: readonly (readonly [string, number | string])[]
  className: string
}

/** Labelled values in a row, e.g. accuracy and streaks. */
export function Stats({ stats, className }: Props) {
  return (
    <dl className={`stats ${className}`}>
      {stats.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
