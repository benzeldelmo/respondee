import { optionLabel } from '../data/questionTypes'

// Results for one question, by type: bars for choices and scales, a table per row for grids,
// and lists for written answers, dates and times.
export default function QuestionStats({ s, limit = 8 }) {
  if (s.answers) {
    return (
      <>
        {s.earliest && <p className="hint">Earliest {s.earliest} · latest {s.latest}</p>}
        <ul className="qstat-list">
          {s.answers.slice(0, limit).map((a, j) => <li key={j}>{a}</li>)}
          {s.answers.length > limit && <li className="muted">and {s.answers.length - limit} more</li>}
          {!s.answers.length && <li className="muted">No answers yet.</li>}
        </ul>
      </>
    )
  }
  if (s.grid) {
    return (
      <div className="qgrid-wrap">
        <table className="qgrid qgrid--stats">
          <thead><tr><th aria-hidden="true" />{s.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {Object.entries(s.grid).map(([row, counts]) => (
              <tr key={row}><th scope="row">{row}</th>{s.columns.map((c) => <td key={c} className="num">{counts[c]}</td>)}</tr>
            ))}
          </tbody>
        </table>
        {s.multi && <p className="hint">People could pick more than one column per row.</p>}
      </div>
    )
  }
  return (
    <>
      {Object.entries(s.counts).map(([opt, c]) => (
        <div key={opt} className="bar-row">
          <span>{optionLabel(s, opt)}</span>
          <div className="bar" aria-hidden="true"><i style={{ width: `${s.percents[opt]}%` }} /></div>
          <span className="num" style={{ textAlign: 'right' }}>{c} · {s.percents[opt]}%</span>
        </div>
      ))}
      {s.multi && <p className="hint">People could pick more than one, so percentages add up to more than 100%.</p>}
      {s.mean != null && <p className="num"><b>{s.type === 'likert' ? 'Weighted mean' : 'Average'} {s.mean.toFixed(2)}</b> <span className="muted">of {s.max ?? 5}</span></p>}
    </>
  )
}
