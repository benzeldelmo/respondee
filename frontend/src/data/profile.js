// Mirrors backend/app/profile.py
export const TRAITS = [
  'Full-time student', 'Part-time student', 'Working student', 'Freelancer', 'Entrepreneur', 'Athlete',
  'Student leader', 'Org officer', 'Scholar', 'Student researcher', 'Living independently', 'Student parent',
  'First-generation college student',
]
export const WORK_TRAITS = ['Working student', 'Freelancer', 'Entrepreneur']
export const LANGUAGES = ['Filipino', 'English', 'Other regional language']
export const LEVELS = ['Undergraduate', 'Graduate']
export const YEARS = [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [5, '5th+'], [6, 'Graduate']]
export const SEXES = [['F', 'Female'], ['M', 'Male'], ['X', 'Prefer not to say']]

export const EMPLOYMENT = {
  type: ['Full-time', 'Part-time', 'Freelance', 'Self-employed'],
  industry: ['IT', 'Education', 'Healthcare', 'Business', 'Government', 'Engineering', 'Others'],
  support: ['Parents', 'Scholarship', 'Personal income', 'Government assistance', 'Combination', 'Others'],
}

export const SENSITIVE = {
  civil_status: { question: 'What is your civil status?', options: ['Single', 'Married', 'Widowed', 'Separated'] },
  pwd: { question: 'Do you identify as a person with disability (PWD)?', options: ['Yes', 'No'] },
  indigenous: { question: 'Do you belong to an Indigenous Cultural Community or Indigenous Peoples group?', options: ['Yes', 'No'] },
  supports_others: { question: 'Are you financially supporting anyone?', options: ['Yes', 'No'] },
}
export const SENSITIVE_LABEL = { civil_status: 'Civil status', pwd: 'PWD', indigenous: 'Indigenous Peoples', supports_others: 'Supports others financially' }
