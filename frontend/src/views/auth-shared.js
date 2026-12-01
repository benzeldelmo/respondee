import { go, takeNext } from '../router'

// Where a signed-in user lands: admins on the admin side, new students in onboarding,
// returning students back where they were.
export function nextPath(u) {
  if (u.is_admin && !u.profile) return '/admin'
  if (!u.profile) return '/onboarding'
  return takeNext() || '/'
}

export function finishSignIn(setUser, toast, u) {
  setUser(u)
  if (u.profile) toast(`Welcome back, ${u.name.split(' ')[0]}`)
  go(nextPath(u))
}
