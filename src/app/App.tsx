import { useEffect, useState } from 'react'
import { defaultState } from '@/domain/cube'
import { createCubeSession, useTheme } from '@/hooks'
import { SimulationPage } from '@/features/simulation'
import { GuidePage, createLessonSession } from '@/features/guide'
import { TrainingPage, trainingUrl } from '@/features/training'
import { Header } from './Header'
import { InfoModals, type InfoModalType } from './InfoModals'
import { TRAINING_HASH, pageFromHistoryState, type PageId } from './routes'

export function App() {
  const { dark, toggleDark } = useTheme()
  const [page, setPage] = useState<PageId>(() =>
    location.hash === TRAINING_HASH ? 'training' : 'simulation',
  )
  const [modal, setModal] = useState<InfoModalType>('')
  const [navLocked, setNavLocked] = useState(false)

  // Persist tab states across page switches
  const [simSession, setSimSession] = useState(() => createCubeSession())
  const [painted, setPainted] = useState(defaultState)
  const [lesson, setLesson] = useState(0)
  const [lessonSession, setLessonSession] = useState(() => createLessonSession(0))

  function navigate(next: PageId, write = true) {
    if (navLocked) return
    setPage(next)
    if (write && page !== next && (page === 'training' || next === 'training')) {
      const url = new URL(location.href)
      if (next === 'training') {
        history.replaceState({ ...history.state, page }, '', url)
        url.hash = TRAINING_HASH.slice(1)
        history.pushState({ page: next }, '', url)
      } else {
        history.pushState({ page: next }, '', trainingUrl(url))
      }
    }
  }

  useEffect(() => {
    const syncHash = () => {
      if (location.hash === TRAINING_HASH && page !== 'training') {
        navigate('training', false)
      } else if (location.hash !== TRAINING_HASH && page === 'training') {
        navigate(pageFromHistoryState(history.state), false)
      }
    }
    window.addEventListener('popstate', syncHash)
    window.addEventListener('hashchange', syncHash)
    syncHash()
    return () => {
      window.removeEventListener('popstate', syncHash)
      window.removeEventListener('hashchange', syncHash)
    }
  }, [page, navLocked])

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <Header
        page={page}
        disabled={navLocked}
        dark={dark}
        onNavigate={navigate}
        onOpenShortcuts={() => setModal('shortcuts')}
        onToggleTheme={toggleDark}
      />

      {page === 'simulation' && (
        <SimulationPage
          session={simSession}
          setSession={setSimSession}
          paused={!!modal}
          onOpenDiagramInfo={() => setModal('diagram')}
          onActiveChange={setNavLocked}
        />
      )}

      {page === 'guide' && (
        <GuidePage
          painted={painted}
          setPainted={setPainted}
          lesson={lesson}
          setLesson={setLesson}
          lessonSession={lessonSession}
          setLessonSession={setLessonSession}
          paused={!!modal}
          onOpenDiagramInfo={() => setModal('diagram')}
          onActiveChange={setNavLocked}
        />
      )}

      {page === 'training' && (
        <TrainingPage paused={!!modal} onOpenDiagramInfo={() => setModal('diagram')} />
      )}

      <InfoModals modal={modal} onClose={() => setModal('')} />
    </div>
  )
}
