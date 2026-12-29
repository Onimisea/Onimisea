export const SERA_WELCOME_DELAY_MS = 5_000
export const SERA_WELCOME_KEY = "sera-welcome-shown"

export function welcomeAlreadyShown(storage: Pick<Storage, "getItem">) {
  try { return storage.getItem(SERA_WELCOME_KEY) === "1" } catch { return false }
}

export function rememberWelcome(storage: Pick<Storage, "setItem">) {
  try { storage.setItem(SERA_WELCOME_KEY, "1") } catch { /* private storage may be unavailable */ }
}
