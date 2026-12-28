import { useSyncExternalStore } from "react"

export interface Store<S extends object> {
  get: () => S
  set: (patch: Partial<S>) => void
  subscribe: (fn: () => void) => () => void
}

export function createStore<S extends object>(initial: S): Store<S> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(patch) {
      const keys = Object.keys(patch) as (keyof S)[]
      // skip no-op updates, the tracker calls this every frame
      if (keys.every((k) => Object.is(state[k], patch[k]))) return
      state = { ...state, ...patch }
      listeners.forEach((fn) => fn())
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

// The selector must return a primitive or a reference held in the state.
export function useStore<S extends object, R>(
  store: Store<S>,
  select: (s: S) => R
): R {
  return useSyncExternalStore(store.subscribe, () => select(store.get()))
}
