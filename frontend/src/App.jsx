import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import { AppCtx } from './app-context'
import Celebrate from './components/Celebrate'
import Shell from './components/Shell'
import { go, useRoute } from './router'
import CreateStudy from './views/CreateStudy'
import Contact from './views/Contact'
import Invite from './views/Invite'
import { Privacy, Terms } from './views/Legal'
import Landing from './views/Landing'
import Feed from './views/Feed'
import MyResearch from './views/MyResearch'
import Onboarding from './views/Onboarding'
import Profile from './views/Profile'
import PrintReport from './views/PrintReport'
import Settings from './views/Settings'
import AdminApp from './views/admin/AdminApp'
import { applyPrefs } from './theme'
import Results from './views/Results'
import SignUp from './views/SignUp'
import Spotlight from './components/Spotlight'
import Login from './views/Login'
import Forgot from './views/Forgot'
import Reset from './views/Reset'
import StudyPage from './views/StudyPage'
import Wallet from './views/Wallet'

export default function App() {
  const route = useRoute()
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(!!localStorage.getItem('userId'))
  const [toastMsg, setToastMsg] = useState('')
  const [party, setParty] = useState(null)
  const [tourOpen, setTourOpen] = useState(false)
  const closeParty = useCallback(() => {
    setParty((p) => { if (p?.after) setTimeout(p.after, 0); return null })
  }, [])

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem('userId')) return setMe(null)
    try {
      setMe(await api('/me'))
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem('session')
        localStorage.removeItem('userId')
        setMe(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refreshMe() }, [refreshMe])
  useEffect(() => { if (me?.settings) applyPrefs(me.settings) }, [me?.settings])

  const toast = useCallback((msg) => {
    setToastMsg(msg)
    clearTimeout(window.__toastT)
    window.__toastT = setTimeout(() => setToastMsg(''), 2800)
  }, [])

  const setUser = useCallback((u) => {
    localStorage.setItem('userId', u.id)
    // A token key (even null) replaces the session; leaving it out keeps the current one
    if ('token' in u) {
      if (u.token) localStorage.setItem('session', u.token)
      else localStorage.removeItem('session')
    }
    if (u.email) setMe(u)
    else return refreshMe()
  }, [refreshMe])

  const signOut = useCallback(() => {
    if (localStorage.getItem('session')) api('/auth/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('session')
    localStorage.removeItem('userId')
    setMe(null)
    go('/signup')
  }, [])

  // Settings > General > Celebrations: when off, a quiet toast replaces the full-screen moment
  const celebrate = useCallback((p) => {
    if (me?.settings?.celebrations === false) {
      toast(p.amount ? `${p.title} +${p.amount} tokens` : p.title)
      p.after?.()
    } else setParty(p)
  }, [me?.settings?.celebrations, toast])

  const startTour = useCallback(() => setTourOpen(true), [])

  // Profile > Help > "Take the tour" links to #/?tour=1
  useEffect(() => {
    if (route.query?.tour === '1' && me?.profile) {
      setTourOpen(true)
      go('/')
    }
  }, [route.query?.tour, me?.profile])

  const ctx = { me, setUser, refreshMe, toast, signOut, celebrate, startTour }

  let page
  if (loading) page = null
  else if (route.name === 'invite') page = <Invite token={route.id} />
  else if (route.name === 'privacy') page = <Privacy />
  else if (route.name === 'terms') page = <Terms />
  else if (route.name === 'contact') page = <Contact topic={route.query?.topic} key={route.query?.topic} />
  else if (route.name === 'welcome' || (!me && route.name === 'feed')) page = <Landing section={route.query?.s} />
  else if (route.name === 'login') page = <Login />
  else if (route.name === 'forgot') page = <Forgot />
  else if (route.name === 'reset') page = <Reset token={route.query?.token || ''} />
  else if (!me || route.name === 'signup') page = <SignUp />
  else if (route.name === 'admin') page = me.is_admin ? <AdminApp section={route.id} /> : <div className="center-page"><p>This page isn't available. <a href="#/">Go home</a></p></div>
  else if (me.is_admin && !me.profile) page = <AdminApp section="overview" />
  else if (!me.profile) page = <Onboarding />
  else if (!me.profile.more_done) page = <Onboarding step={2} />
  else if (route.name === 'onboarding') page = <Onboarding step={2} />
  else if (route.name === 'print') page = <PrintReport id={route.id} mode={route.query?.mode} />
  else page = <Shell route={route}>{screen(route)}</Shell>

  return (
    <AppCtx.Provider value={ctx}>
      {page}
      {tourOpen && me && <Spotlight userId={me.id} onClose={() => setTourOpen(false)} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {party && <Celebrate {...party} onClose={closeParty} />}
    </AppCtx.Provider>
  )
}

function screen(route) {
  switch (route.name) {
    case 'feed':
      return <Feed />
    case 'explore':
      return <Feed explore key="explore" />
    case 'study':
      return <StudyPage id={route.id} />
    case 'create':
      return <CreateStudy />
    case 'wallet':
      return <Wallet />
    case 'my':
      return <MyResearch />
    case 'results':
      return <Results id={route.id} />
    case 'profile':
      return <Profile />
    case 'settings':
      return <Settings />
    default:
      return <div className="empty">Coming soon</div>
  }
}
