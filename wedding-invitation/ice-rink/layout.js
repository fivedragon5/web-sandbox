const scene = document.getElementById('scene')
const content = scene.querySelector('.content')
const layout = scene.querySelector('.layout-fit')
let frame

function fit() {
  frame = undefined
  // visualViewport reflects the usable height inside mobile app toolbars.
  // Round up so fractional viewport heights cannot expose a bottom seam.
  const height = Math.ceil(window.visualViewport?.height || window.innerHeight)
  document.documentElement.style.setProperty('--viewport-height', `${height}px`)
  let scale = 1
  scene.style.setProperty('--fit-scale', '1')
  // Re-measure because the button compensates for scale to stay touch-sized.
  for (let attempt = 0; attempt < 6; attempt++) {
    const next = Math.min(1, content.clientHeight / Math.max(1, layout.offsetHeight))
    scene.style.setProperty('--fit-scale', String(next))
    if (Math.abs(next - scale) < .001) break
    scale = next
  }
}

function scheduleFit() {
  if (!frame) frame = requestAnimationFrame(fit)
}

const observer = new ResizeObserver(scheduleFit)
observer.observe(content)
observer.observe(layout)
window.addEventListener('resize', scheduleFit)
window.visualViewport?.addEventListener('resize', scheduleFit)
document.fonts.ready.then(scheduleFit)
window.addEventListener('pagehide', () => { observer.disconnect(); cancelAnimationFrame(frame) })
window.addEventListener('pageshow', event => {
  if (event.persisted) { observer.observe(content); observer.observe(layout); scheduleFit() }
})
fit()
