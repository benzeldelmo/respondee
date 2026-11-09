// Common degree programs and the research field each belongs to (fields.js). "Other" lets a student type theirs.
const BY_FIELD = {
  'Information Technology': ['BS Information Technology', 'BS Information Systems'],
  'Computer Science': ['BS Computer Science', 'BS Computer Engineering'],
  Engineering: ['BS Civil Engineering', 'BS Electrical Engineering', 'BS Electronics Engineering', 'BS Mechanical Engineering',
    'BS Chemical Engineering', 'BS Industrial Engineering', 'BS Architecture'],
  Education: ['Bachelor of Elementary Education', 'Bachelor of Secondary Education', 'Bachelor of Physical Education',
    'Bachelor of Technology and Livelihood Education', 'Bachelor of Early Childhood Education'],
  'Business and Management': ['BS Business Administration', 'BS Accountancy', 'BS Management Accounting',
    'BS Entrepreneurship', 'BS Hospitality Management', 'BS Tourism Management', 'BS Customs Administration'],
  'Health Sciences': ['BS Nursing', 'BS Medical Technology', 'BS Pharmacy', 'BS Nutrition and Dietetics', 'BS Physical Therapy'],
  Psychology: ['BS Psychology', 'AB Psychology'],
  'Social Sciences': ['AB Political Science', 'AB Sociology', 'BS Criminology', 'BS Social Work', 'AB Economics', 'BS Public Administration'],
  'Communication and Media': ['AB Communication', 'AB Journalism', 'BA Broadcasting', 'BS Development Communication'],
  'Natural Sciences': ['BS Biology', 'BS Chemistry', 'BS Mathematics', 'BS Physics', 'BS Environmental Science', 'BS Statistics'],
  'Arts and Humanities': ['AB English Language', 'AB Filipino', 'AB History', 'AB Philosophy', 'BA Fine Arts', 'BS Interior Design'],
  Agriculture: ['BS Agriculture', 'BS Agricultural and Biosystems Engineering', 'BS Fisheries', 'BS Forestry', 'BS Food Technology'],
}

export const PROGRAMS = Object.entries(BY_FIELD)
  .flatMap(([field, list]) => list.map((program) => ({ program, field })))
  .sort((a, b) => a.program.localeCompare(b.program))

export const OTHER_PROGRAM = 'Other program'

export function fieldOf(program) {
  return PROGRAMS.find((p) => p.program === program)?.field
}
