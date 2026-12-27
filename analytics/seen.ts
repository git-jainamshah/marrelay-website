/** Runs `fn` once, when a fair part of the element is really on screen. Returns a stop function. */
export function onSeen(el: Element | null, fn: () => void): () => void {
  if (!el) return () => {}
  if (!('IntersectionObserver' in window)) { fn(); return () => {} }
  // a tall form on a phone never fits, so filling a third of the screen counts too
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting && (e.intersectionRatio >= 0.3 || e.intersectionRect.height >= innerHeight / 3))) { io.disconnect(); fn() }
  }, { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3] })
  io.observe(el)
  return () => io.disconnect()
}
