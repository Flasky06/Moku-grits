import { storeInfo } from '@/config/store'

// When the Admin was last used on this device. Kept in the browser, so every open tab
// shares it and it still counts after the tab or the computer was closed.
const KEY = 'admin-last-used'
const LIMIT = storeInfo.adminIdleMinutes * 60_000

// How long the warning shows before signing out.
export const IDLE_WARNING = 60_000

let memory = 0 // used when the browser blocks storage

export function markUsed() {
  memory = Date.now()
  try {
    localStorage.setItem(KEY, String(memory))
  } catch {
    // This tab still keeps its own time.
  }
}

/** Milliseconds until sign-out; 0 or less means it's due. Never used before = the full time. */
export function idleTimeLeft() {
  let last = memory
  try {
    last = Number(localStorage.getItem(KEY)) || memory
  } catch {
    // Use this tab's own time.
  }
  // The full time is also the most there can be, in case the computer's clock was changed.
  return last ? Math.min(LIMIT, last + LIMIT - Date.now()) : LIMIT
}
