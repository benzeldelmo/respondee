// Question types, like Google Forms. Mirrors backend/app/questions.py.
import { AlignLeft, Calendar, CheckSquare, ChevronDownSquare, CircleDot, Clock, Grid3x3, LayoutGrid, SlidersHorizontal, Star, TextCursorInput, ThumbsUp } from 'lucide-react'

const base = { description: '', required: true, options: [], rows: [], scale_min: 1, scale_max: 5, min_label: '', max_label: '', allow_other: false }

export const QTYPES = [
  { type: 'text', label: 'Short answer', icon: TextCursorInput, seconds: 30 },
  { type: 'paragraph', label: 'Paragraph', icon: AlignLeft, seconds: 60 },
  { type: 'mc', label: 'Multiple choice', icon: CircleDot, seconds: 15, options: ['', ''] },
  { type: 'checkbox', label: 'Checkboxes', icon: CheckSquare, seconds: 20, options: ['', ''] },
  { type: 'dropdown', label: 'Dropdown', icon: ChevronDownSquare, seconds: 15, options: ['', '', ''] },
  { type: 'likert', label: 'Likert (agree–disagree)', icon: ThumbsUp, seconds: 15 },
  { type: 'scale', label: 'Linear scale', icon: SlidersHorizontal, seconds: 15 },
  { type: 'rating', label: 'Rating', icon: Star, seconds: 10 },
  { type: 'mc_grid', label: 'Multiple-choice grid', icon: Grid3x3, seconds: 10, options: ['', ''], rows: ['', ''] },
  { type: 'checkbox_grid', label: 'Checkbox grid', icon: LayoutGrid, seconds: 10, options: ['', ''], rows: ['', ''] },
  { type: 'date', label: 'Date', icon: Calendar, seconds: 15 },
  { type: 'time', label: 'Time', icon: Clock, seconds: 15 },
]
export const QTYPE = Object.fromEntries(QTYPES.map((t) => [t.type, t]))
export const CHOICE = ['mc', 'checkbox', 'dropdown']
export const GRID = ['mc_grid', 'checkbox_grid']

export function newQuestion(type) {
  const t = QTYPE[type]
  return { ...base, type, text: '', options: [...(t.options || [])], rows: [...(t.rows || [])] }
}

const filled = (xs) => xs.map((x) => x.trim()).filter(Boolean)

export function draftError(q) {
  if (!q.text.trim()) return 'Write the question'
  if (CHOICE.includes(q.type) && filled(q.options).length < 2) return 'Add at least 2 options'
  if (GRID.includes(q.type) && (filled(q.rows).length < 1 || filled(q.options).length < 2)) return 'Add at least 1 row and 2 columns'
  if (q.type === 'scale' && !(q.scale_min < q.scale_max)) return 'The scale needs a higher end than start'
  return ''
}

export const isBlank = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)

export function isAnswered(q, v) {
  if (isBlank(v)) return false
  if (typeof v === 'string') return !!v.trim()
  if (GRID.includes(q.type)) return q.rows.every((r) => !isBlank(v[r]))
  return true
}

export const estSeconds = (q) => (GRID.includes(q.type) ? 10 * Math.max(1, q.rows?.length || 1) : QTYPE[q.type]?.seconds || 15)

export function scaleRange(q) {
  return q.type === 'scale' ? [q.scale_min, q.scale_max] : [1, 5]
}

const LIKERT_LABEL = { 1: 'Strongly disagree', 5: 'Strongly agree' }

// How a counted option reads in results
export function optionLabel(s, opt) {
  if (s.type === 'likert') return `${opt}${LIKERT_LABEL[opt] ? ` · ${LIKERT_LABEL[opt]}` : ''}`
  if (s.type === 'rating') return `${opt} ${opt === '1' ? 'star' : 'stars'}`
  return opt
}

