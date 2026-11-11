import { go, takeNext } from '../router'

// Where a freshly signed-in user goes: admins to the admin side, returning students to where they were.
export function finishSignIn(setUser, toast, u) {
  setUser(u)
  if (u.is_admin && !u.profile) go('/admin')
  else if (u.profile) {
    go(takeNext() || '/')
    toast(`Welcome back, ${u.name.split(' ')[0]}`)
  } else go('/onboarding')
}
