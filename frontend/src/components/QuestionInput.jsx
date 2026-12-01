import { Star } from 'lucide-react'
import { GRID, scaleRange } from '../data/questionTypes'
import SearchSelect from './SearchSelect'

// One question as a respondent answers it.
export default function QuestionInput({ n, q, value, onChange }) {
  const name = `q-${q.id}`
  const toggle = (list, o) => (list.includes(o) ? list.filter((x) => x !== o) : [...list, o])
  const isOther = q.type === 'mc' && q.allow_other && typeof value === 'string' && !q.options.includes(value)
  const [lo, hi] = scaleRange(q)
  const nums = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)

  return (
    <fieldset className="question" style={{ border: 0, padding: 0 }}>
      <legend className="qtext">
        {n}. {q.text}{q.required ? <span className="q-req" aria-label="required"> *</span> : <span className="q-opt-tag"> (optional)</span>}
      </legend>
      {q.description && <p className="hint q-desc">{q.description}</p>}

      {q.type === 'text' && <input className="input" value={value || ''} maxLength={2000} onChange={(e) => onChange(e.target.value)} aria-label={q.text} />}
      {q.type === 'paragraph' && <textarea className="textarea" rows={4} value={value || ''} maxLength={5000} onChange={(e) => onChange(e.target.value)} aria-label={q.text} />}

      {q.type === 'mc' && (
        <>
          {q.options.map((o) => (
            <label key={o} className="radio"><input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} /> {o}</label>
          ))}
          {q.allow_other && (
            <label className="radio radio--other">
              <input type="radio" name={name} checked={isOther} onChange={() => onChange(isOther ? value : ' ')} /> Other:
              <input className="input input--inline" value={isOther ? value.trimStart() : ''} maxLength={200} placeholder="Type your answer"
                onFocus={() => !isOther && onChange(' ')} onChange={(e) => onChange(e.target.value || ' ')} aria-label="Other answer" />
            </label>
          )}
        </>
      )}

      {q.type === 'checkbox' && q.options.map((o) => (
        <label key={o} className="radio"><input type="checkbox" checked={(value || []).includes(o)} onChange={() => onChange(toggle(value || [], o))} /> {o}</label>
      ))}

      {q.type === 'dropdown' && (
        <SearchSelect id={name} label="Choose" options={q.options.map((o) => ({ value: o, label: o }))} value={value || ''} onChange={onChange} placeholder="Choose or type to search" />
      )}

      {(q.type === 'likert' || q.type === 'scale') && (
        <>
          <div className="likert" style={{ gridTemplateColumns: `repeat(${nums.length}, minmax(0, 1fr))` }}>
            {nums.map((v) => <button type="button" key={v} aria-pressed={value === v} aria-label={`${v} of ${hi}`} onClick={() => onChange(v)}>{v}</button>)}
          </div>
          <div className="likert-ends">
            <span>{q.type === 'likert' ? 'Strongly disagree' : q.min_label}</span>
            <span>{q.type === 'likert' ? 'Strongly agree' : q.max_label}</span>
          </div>
        </>
      )}

      {q.type === 'rating' && (
        <div className="stars" role="radiogroup" aria-label={q.text}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button type="button" key={v} role="radio" aria-checked={value === v} aria-label={`${v} star${v > 1 ? 's' : ''}`} className={value >= v ? 'on' : ''} onClick={() => onChange(v)}>
              <Star size={30} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {GRID.includes(q.type) && (
        <div className="qgrid-wrap">
          <table className="qgrid">
            <thead><tr><th aria-hidden="true" />{q.options.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {q.rows.map((r) => {
                const cur = (value || {})[r]
                return (
                  <tr key={r}>
                    <th scope="row">{r}</th>
                    {q.options.map((c) => (
                      <td key={c}>
                        {q.type === 'mc_grid'
                          ? <input type="radio" name={`${name}-${r}`} aria-label={`${r}: ${c}`} checked={cur === c} onChange={() => onChange({ ...(value || {}), [r]: c })} />
                          : <input type="checkbox" aria-label={`${r}: ${c}`} checked={(cur || []).includes(c)} onChange={() => {
                            const next = toggle(cur || [], c)
                            const v = { ...(value || {}), [r]: next }
                            if (!next.length) delete v[r]
                            onChange(v)
                          }} />}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {q.type === 'date' && <input type="date" className="input" style={{ maxWidth: 220 }} value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={q.text} />}
      {q.type === 'time' && <input type="time" className="input" style={{ maxWidth: 160 }} value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={q.text} />}
    </fieldset>
  )
}
