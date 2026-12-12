const scene = document.getElementById('scene')
const ticket = scene.querySelector('.ticket')
const embeddedBrowser = /KAKAOTALK|; wv\)/i.test(navigator.userAgent)
scene.classList.toggle('webview', embeddedBrowser)
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
const stages = [
  { className: 'names-visible', label: 'TWO HEARTS. ONE TEAM.', duration: 2200 },
  { className: 'date-visible', label: 'GAME DAY', duration: 2700 },
  { className: 'rink-visible', label: 'OUR RINK', duration: 900 },
  { className: 'admit-visible', label: 'ADMIT 02 · ONE TEAM', duration: 1500 },
  { className: 'forever-visible', label: 'OUR FOREVER STARTS HERE', duration: 700 },
  { className: 'cta-visible', label: 'ENTER OUR NEXT SEASON', duration: 0 },
]
let desired = stages.length - 1
let revealed = -1
let busy = false
let timer
let idleTimer
let frame
let active = true
let targetX = 0
let targetY = 0
let highlightPlayed = false

function revealNext() {
  if (!active || busy || revealed >= desired || motionPreference.matches) return
  const next = stages[++revealed]
  scene.classList.add(next.className)
  scene.querySelector('#chapter-number').textContent = String(revealed + 4).padStart(2, '0')
  scene.querySelector('#chapter-label').textContent = next.label
  busy = true
  timer = setTimeout(() => { busy = false; revealNext() }, next.duration)
  if (revealed === stages.length - 1) startIdle()
}

function startIdle() {
  clearTimeout(idleTimer)
  if (highlightPlayed) {
    scene.classList.remove('highlighted')
    if (active && !motionPreference.matches) scene.classList.add('idle')
    return
  }
  idleTimer = setTimeout(() => {
    if (!active || motionPreference.matches) return
    highlightPlayed = true
    scene.classList.add('highlighted')
    idleTimer = setTimeout(() => {
      scene.classList.remove('highlighted')
      if (active && !motionPreference.matches) scene.classList.add('idle')
    }, 2800)
  }, 2600)
}

function animate() {
  if (!active || motionPreference.matches) { frame = undefined; return }
  if (!scene.classList.contains('entering')) {
    ticket.style.setProperty('--tilt-x', `${targetX.toFixed(2)}deg`)
    ticket.style.setProperty('--tilt-y', `${targetY.toFixed(2)}deg`)
    ticket.style.setProperty('--depth-x', `${(-targetY * .8).toFixed(2)}px`)
    ticket.style.setProperty('--depth-y', `${(targetX * .8).toFixed(2)}px`)
  }
  frame = undefined
}

function scheduleFrame() {
  if (!frame && active && !motionPreference.matches) frame = requestAnimationFrame(animate)
}

function configure() {
  clearTimeout(timer)
  clearTimeout(idleTimer)
  scene.classList.remove('highlighted')
  busy = false
  scene.classList.toggle('film', !motionPreference.matches)
  if (motionPreference.matches) {
    cancelAnimationFrame(frame)
    frame = undefined
    ticket.style.removeProperty('--tilt-x')
    ticket.style.removeProperty('--tilt-y')
  } else if (revealed === stages.length - 1) {
    startIdle()
  } else {
    // Let the headline and ticket settle before the automatic story begins.
    timer = setTimeout(revealNext, revealed < 0 ? 2800 : 0)
    scheduleFrame()
  }
}

ticket.addEventListener('pointermove', event => {
  if (embeddedBrowser || motionPreference.matches || scene.classList.contains('entering')) return
  const rect = ticket.getBoundingClientRect()
  targetX = Math.max(-4, Math.min(4, -(event.clientY - rect.top - rect.height / 2) / rect.height * 8))
  targetY = Math.max(-4, Math.min(4, (event.clientX - rect.left - rect.width / 2) / rect.width * 8))
  scheduleFrame()
}, { passive: true })

function resetTilt() { targetX = 0; targetY = 0; scheduleFrame() }
ticket.addEventListener('pointerleave', resetTilt)
ticket.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') resetTilt() })
ticket.addEventListener('pointercancel', resetTilt)

ticket.addEventListener('pointerdown', event => {
  if (embeddedBrowser || motionPreference.matches || scene.classList.contains('entering')) return
  if (event.target.closest('#enter')) {
    event.target.closest('#enter').animate([
      { transform: 'scale(1)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' },
    ], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' })
  } else {
    scene.querySelector('.ticket-float').animate([
      { transform: 'scale(1)' }, { transform: 'scale(.98)' }, { transform: 'scale(1)' },
    ], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
}, { passive: true })

// Keyboard users can enter without waiting for the automatic sequence.
ticket.addEventListener('focusin', () => {
  clearTimeout(timer)
  busy = false
  revealed = stages.length - 1
  for (const item of stages) scene.classList.add(item.className)
  startIdle()
})
scene.querySelector('#enter').addEventListener('click', () => {
  clearTimeout(timer)
  clearTimeout(idleTimer)
  scene.classList.remove('idle', 'highlighted')
  active = false
  cancelAnimationFrame(frame)
  ticket.style.setProperty('--tilt-x', '0deg')
  ticket.style.setProperty('--tilt-y', '0deg')
})
motionPreference.addEventListener('change', configure)
window.addEventListener('pagehide', () => {
  active = false
  clearTimeout(timer)
  clearTimeout(idleTimer)
  cancelAnimationFrame(frame)
})
window.addEventListener('pageshow', event => { if (event.persisted) { active = true; configure() } })
document.addEventListener('visibilitychange', () => {
  scene.classList.toggle('motion-paused', document.hidden)
})
configure()
