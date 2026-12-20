// The on-device store (TinyBase, SpellRR pattern). A MergeableStore so it can
// sync to a Worker later without a data migration; for now it persists to
// IndexedDB only.

import { createMergeableStore } from 'tinybase'
import { createIndexedDbPersister } from 'tinybase/persisters/persister-indexed-db'

export const STORE_DB_NAME = 'jball'

export const store = createMergeableStore()

let started: Promise<void> | null = null

/** Load saved scores and settings, then keep saving. Safe to call more than once. */
export function startPersistence(): Promise<void> {
  if (started) return started
  started = (async () => {
    try {
      if (typeof indexedDB === 'undefined') return
      const persister = createIndexedDbPersister(store, STORE_DB_NAME)
      await persister.startAutoLoad()
      await persister.startAutoSave()
    } catch {
      // Private windows and blocked storage: play on without saving.
    }
  })()
  return started
}

/**
 * Asks the browser not to clear saved scores and settings when the phone runs
 * short of space. Called only where an installed app makes the phone the only
 * copy (src/lib/playApp.ts, keepSavesHere): Chrome grants or refuses without a
 * word, but Firefox asks the player. Best effort, once per load.
 */
export async function askToKeepSaves(): Promise<void> {
  try {
    const storage = navigator.storage
    if (!storage?.persist || (await storage.persisted())) return
    if (navigator.webdriver) performance.mark('store:persist')
    await storage.persist()
  } catch {
    // Not offered here: saves stay best effort.
  }
}
