/** Resolves when the browser has a quiet moment (Safari just gets a short wait). */
export const idle = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1200 })
    else setTimeout(resolve, 120)
  })
