import { useEffect, useState } from 'react'
import Button from '@/components/admin/Button'
import Modal from '@/components/admin/Modal'
import { useAuth } from '@/context/AuthContext'
import { IDLE_WARNING, idleTimeLeft, markUsed } from '@/utils/idle'

const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'scroll']

// Signs out when nobody has used the Admin for a while (storeInfo.adminIdleMinutes), after a
// one-minute warning. Wraps the Admin pages, which stay hidden once the time is up.
export default function IdleSignOut({ children }) {
  const { signOutIdle } = useAuth()
  const [left, setLeft] = useState(idleTimeLeft)
  const expired = left <= 0
  const warning = !expired && left <= IDLE_WARNING

  useEffect(() => {
    if (idleTimeLeft() > IDLE_WARNING) markUsed() // opening the Admin counts as using it

    // Computers slow down timers in hidden tabs and stop them while asleep, so this always
    // goes by the clock, and checks again as soon as the tab is back in view.
    const check = () => {
      const now = idleTimeLeft()
      // Nothing to redraw until the warning is due.
      setLeft((before) => (now > IDLE_WARNING && before > IDLE_WARNING ? before : now))
    }

    let lastMark = Date.now()
    const onActivity = () => {
      if (Date.now() - lastMark < 5000) return
      // Once the warning shows, only its button counts: a bumped mouse shouldn't.
      if (idleTimeLeft() <= IDLE_WARNING) return check()
      lastMark = Date.now()
      markUsed()
    }

    const timer = setInterval(check, 1000)
    const options = { capture: true, passive: true }
    ACTIVITY.forEach((type) => window.addEventListener(type, onActivity, options))
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      ACTIVITY.forEach((type) => window.removeEventListener(type, onActivity, options))
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [])

  useEffect(() => {
    if (expired) signOutIdle()
  }, [expired, signOutIdle])

  if (expired) return null

  function stay() {
    // The time may have run out while the computer was asleep, just before this press.
    if (idleTimeLeft() > 0) markUsed()
    setLeft(idleTimeLeft())
  }

  const seconds = Math.ceil(left / 1000)
  return (
    <>
      {children}
      {warning && (
        <Modal title="Are you still there?" onClose={stay}>
          <p className="text-sm text-ink-muted">
            You’ll be signed out in <span className="font-semibold text-ink tabular-nums">{seconds}</span> {seconds === 1 ? 'second' : 'seconds'}. Anything you
            haven’t saved will be lost.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={signOutIdle}>
              Sign out
            </Button>
            <Button onClick={stay} data-autofocus>
              Stay signed in
            </Button>
          </div>
        </Modal>
      )}
    </>
  )
}
