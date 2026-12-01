import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { FIELDS as CATEGORIES } from '../data/fields'
import MayQualify from '../components/MayQualify'
import StudyPost from '../components/StudyPost'

const TABS = [['foryou', 'For you'], ['trending', 'Trending'], ['latest', 'Latest']]

export default function Feed({ explore = false }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('foryou')
  const [cat, setCat] = useState('')

  const loadFeed = () => api('/feed').then(setItems).catch((e) => setError(e.message))
  useEffect(() => { loadFeed() }, [])

  const shown = useMemo(() => {
    let list = [...(items || [])]
    if (cat) list = list.filter((s) => s.category === cat)
    if (tab === 'trending') list.sort((a, b) => b.post.heart_count - a.post.heart_count)
    if (tab === 'latest') list.sort((a, b) => b.post.created_at - a.post.created_at)
    return list
  }, [items, tab, cat])

  // Only categories that have studies right now, so the filter row stays short
  const counts = (items || []).reduce((m, x) => ({ ...m, [x.category]: (m[x.category] || 0) + 1 }), {})

  return (
    <>
      <div className="col-head">
        {explore ? (
          <div className="col-title" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <h1>Explore</h1>
            <div className="chips chips-scroll" role="group" aria-label="Filter by category">
              <button className="toggle-chip" aria-pressed={!cat} onClick={() => setCat('')}>All <span className="num chip-count">{items?.length ?? ''}</span></button>
              {CATEGORIES.filter((c) => counts[c]).map((c) => (
                <button key={c} className="toggle-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c} <span className="num chip-count">{counts[c]}</span></button>
              ))}
            </div>
          </div>
        ) : (
          <div className="tabs" role="tablist">
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
        )}
      </div>
      {!explore && <MayQualify onAnswered={loadFeed} />}
      {error && <p className="notice bad" style={{ margin: 16 }}>{error}</p>}
      {items === null && !error && [0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 220, margin: 16 }} />)}
      {items && shown.length === 0 && (
        <div className="empty">
          <h2 style={{ color: 'var(--ink)' }}>Nothing here yet</h2>
          <p>{cat ? 'No open questionnaires in this category match your profile.' : 'No questionnaires match your profile yet. Check back soon.'}</p>
        </div>
      )}
      {shown.map((s) => (
        <StudyPost key={s.id} study={s} action={<a className="btn btn-dark btn-sm" href={`#/study/${s.id}`} onClick={(e) => e.stopPropagation()}>Participate</a>} />
      ))}
    </>
  )
}
