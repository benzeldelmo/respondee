import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

// Accessible searchable select (ARIA combobox + listbox).
// options: [{ value, label }]; value: the selected option's value; onChange(value).
export default function SearchSelect({ id, label, options, value, onChange, placeholder = 'Type to search', max = 8 }) {
  const listId = useId()
  const selected = options.find((o) => o.value === value)
  const [text, setText] = useState(selected?.label || '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrap = useRef(null)

  useEffect(() => { setText(selected?.label || '') }, [selected?.label])

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase()
    if (!q || q === selected?.label.toLowerCase()) return options.slice(0, max)
    const starts = options.filter((o) => o.label.toLowerCase().startsWith(q))
    const has = options.filter((o) => !o.label.toLowerCase().startsWith(q) && o.label.toLowerCase().includes(q))
    return [...starts, ...has].slice(0, max)
  }, [text, options, selected, max])

  useEffect(() => {
    const close = (e) => { if (!wrap.current?.contains(e.target)) { setOpen(false); setText(selected?.label || '') } }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [selected])

  function pick(o) {
    onChange(o.value)
    setText(o.label)
    setOpen(false)
  }

  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, matches.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && open && matches[active]) { e.preventDefault(); pick(matches[active]) }
    else if (e.key === 'Escape') { setOpen(false); setText(selected?.label || '') }
  }

  return (
    <div className="field search-select" ref={wrap}>
      <label htmlFor={id}>{label}</label>
      <div className="search-select__box">
        <input
          id={id}
          className="input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
          onFocus={(e) => { setOpen(true); e.target.select() }}
          onKeyDown={onKey}
        />
        <ChevronDown size={18} className="search-select__icon" aria-hidden="true" />
      </div>
      {open && (
        <ul className="search-select__list" role="listbox" id={listId}>
          {matches.length === 0 && <li className="search-select__empty">No matches</li>}
          {matches.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              data-active={i === active || undefined}
              onMouseDown={(e) => { e.preventDefault(); pick(o) }}
              onMouseEnter={() => setActive(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
