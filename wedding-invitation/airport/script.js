const airport = document.querySelector('.airport')
const ticketLayer = document.querySelector('.ticket-layer')
const ticketTrigger = document.querySelector('#ticket-trigger')
const board = document.querySelector('.board')
const boardButton = document.querySelector('#board-button')
const scanStatus = document.querySelector('.scan-status')
const flipTexts = [...document.querySelectorAll('.flip-text')]
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const ticket = document.querySelector('.ticket')
const barcode = document.querySelector('.barcode')
let flipTimer
let scanning = false
let issuing = false
const ticketTimers = new Set()
let introComplete = false
let clockTimer
let refreshTimer
let statusTimer
let finishStatusTimer
let planeTimer
let planeLandingTimer
let pendingUpdate
let flightCursor = 0
let replacementCursor = 0
let accentTimer
let accentEndTimer
let activeAccent
let initialAccent = 0
let buttonArrowPlayed = false
let tapHintTimer
let tapHintEndTimer
let tapHintsShown = 0
let nextTapHintAt = 0
const accents = [
  { className: 'has-sheen', duration: 2000, min: 7000, max: 10000, nextAt: 0 },
  { className: 'has-line-glow', duration: 1000, min: 4000, max: 6000, nextAt: 0 },
  { className: 'has-button-shine', duration: 1000, min: 6000, max: 8000, nextAt: 0 },
]
const countdown = document.querySelector('.countdown')
const countdownDays = document.querySelector('#countdown-days')
const countdownTime = document.querySelector('#countdown-time')
const weddingTime = Date.parse('2027-02-21T14:30:00+09:00')
const paperPlane = document.querySelector('.board-heading svg')
const flightStates = ['ON TIME', 'BOARDING', 'FINAL CALL', 'DEPARTED']
const replacementCities = ['TOKYO', 'ROME', 'VIENNA', 'SINGAPORE', 'AMSTERDAM', 'SYDNEY', 'OSAKA', 'LISBON', 'PRAGUE', 'HELSINKI']

function canRunLive() {
  return !document.hidden && !airport.classList.contains('ticket-visible')
}

function countdownParts(now) {
  const secondsLeft = Math.max(0, Math.ceil((weddingTime - now) / 1000))
  return {
    boarding: secondsLeft === 0,
    days: Math.floor(secondsLeft / 86400),
    hours: Math.floor(secondsLeft / 3600) % 24,
    minutes: Math.floor(secondsLeft / 60) % 60,
    seconds: secondsLeft % 60,
  }
}

function updateClock() {
  const now = Date.now()
  const remaining = countdownParts(now)
  countdown.classList.toggle('is-boarding', remaining.boarding)
  if (remaining.boarding) {
    countdownTime.textContent = 'NOW BOARDING'
    countdown.setAttribute('aria-label', '예식 시간이 되었습니다. 탑승을 시작합니다.')
    return
  }
  countdownDays.textContent = String(remaining.days)
  countdownTime.textContent = [remaining.hours, remaining.minutes, remaining.seconds]
    .map(value => String(value).padStart(2, '0')).join(':')
  countdown.setAttribute('aria-label', `결혼식까지 ${remaining.days}일 ${remaining.hours}시간 ${remaining.minutes}분 ${remaining.seconds}초 남았습니다.`)
  clockTimer = window.setTimeout(updateClock, 1000 - now % 1000)
}

function stopLive() {
  window.clearTimeout(tapHintTimer)
  window.clearTimeout(tapHintEndTimer)
  airport.classList.remove('has-tap-hint')
  airport.classList.remove('button-glow-live')
  airport.classList.remove('ticket-action-live')
  window.clearTimeout(clockTimer)
  window.clearTimeout(refreshTimer)
  window.clearTimeout(statusTimer)
  window.clearTimeout(finishStatusTimer)
  window.clearTimeout(planeTimer)
  window.clearTimeout(planeLandingTimer)
  paperPlane.classList.remove('is-flying')
  window.clearTimeout(accentTimer)
  window.clearTimeout(accentEndTimer)
  accents.forEach(effect => airport.classList.remove(effect.className))
  airport.classList.remove('first-button-shine')
  activeAccent = undefined
  // Complete any half-flipped text before pausing.
  pendingUpdate?.()
  pendingUpdate = undefined
  document.querySelectorAll('.is-updating').forEach(cell => cell.classList.remove('is-updating'))
}

function scheduleRefresh() {
  if (!introComplete || !canRunLive()) return
  refreshTimer = window.setTimeout(refreshFlight, 6000 + Math.random() * 3000)
}

function refreshFlight() {
  if (!canRunLive()) return
  if (paperPlane.classList.contains('is-flying') || activeAccent) {
    refreshTimer = window.setTimeout(refreshFlight, 250)
    return
  }
  const flights = [...document.querySelectorAll('.flight:not(.selected):not(.milestone):not(.personal-flight)')]
    .filter(row => row.getClientRects().length > 0)
  if (!flights.length) return
  const row = flights[flightCursor++ % flights.length]
  const cell = row.querySelector('.flight-status')
  const state = cell.textContent.trim()
  pendingUpdate = () => {
    if (state === 'DEPARTED') {
      const destination = row.querySelector('.flip-text')
      const occupied = [...document.querySelectorAll('.flip-text')].map(text => text.dataset.final)
      let city
      do {
        city = replacementCities[replacementCursor++ % replacementCities.length]
      } while (occupied.includes(city))
      destination.dataset.final = city
      destination.textContent = city
      row.querySelector('small').textContent = `TA ${String(500 + replacementCursor).padStart(3, '0')} · GATE ${String(10 + replacementCursor % 15).padStart(2, '0')}`
      // Keep this departure slot so live replacements preserve chronological order.
      cell.textContent = 'ON TIME'
    } else {
      cell.textContent = flightStates[(flightStates.indexOf(state) + 1) % flightStates.length]
    }
  }
  if (reducedMotion.matches) {
    pendingUpdate()
    pendingUpdate = undefined
  } else {
    cell.classList.add('is-updating')
    statusTimer = window.setTimeout(() => {
      pendingUpdate?.()
      pendingUpdate = undefined
    }, 200)
    finishStatusTimer = window.setTimeout(() => cell.classList.remove('is-updating'), 400)
  }
  scheduleRefresh()
}

function schedulePlane() {
  if (!introComplete || !canRunLive() || reducedMotion.matches) return
  planeTimer = window.setTimeout(flyPlane, 10000 + Math.random() * 4000)
}

function flyPlane() {
  if (!canRunLive() || reducedMotion.matches) return
  if (document.querySelector('.is-updating') || activeAccent) {
    planeTimer = window.setTimeout(flyPlane, 250)
    return
  }
  paperPlane.classList.add('is-flying')
  planeLandingTimer = window.setTimeout(() => {
    paperPlane.classList.remove('is-flying')
    schedulePlane()
  }, 1500)
}

function startLive() {
  stopLive()
  if (!document.hidden && airport.classList.contains('ticket-visible') && !scanning && !issuing && !reducedMotion.matches) {
    airport.classList.add('ticket-action-live')
    scheduleTapHint()
  }
  if (!canRunLive()) return
  updateClock()
  if (introComplete && !reducedMotion.matches) airport.classList.add('button-glow-live')
  scheduleRefresh()
  schedulePlane()
  scheduleAccent()
}

function scheduleTapHint() {
  if (tapHintsShown >= 2) return
  const delay = tapHintsShown === 0 ? 500 : Math.max(500, nextTapHintAt - Date.now())
  tapHintTimer = window.setTimeout(() => {
    if (document.hidden || scanning || issuing || reducedMotion.matches || !airport.classList.contains('ticket-visible')) return
    tapHintsShown += 1
    airport.classList.add('has-tap-hint')
    tapHintEndTimer = window.setTimeout(() => {
      airport.classList.remove('has-tap-hint')
      nextTapHintAt = Date.now() + 5000
      scheduleTapHint()
    }, 1200)
  }, delay)
}

function scheduleAccent() {
  if (!introComplete || !canRunLive() || reducedMotion.matches) return
  const effect = initialAccent < accents.length
    ? accents[initialAccent]
    : accents.reduce((first, next) => next.nextAt < first.nextAt ? next : first)
  const delay = initialAccent < accents.length ? 250 : Math.max(250, effect.nextAt - performance.now())
  accentTimer = window.setTimeout(() => playAccent(effect), delay)
}

function playAccent(effect) {
  if (!canRunLive() || reducedMotion.matches) return
  if (paperPlane.classList.contains('is-flying') || document.querySelector('.is-updating')) {
    accentTimer = window.setTimeout(() => playAccent(effect), 250)
    return
  }
  activeAccent = effect
  effect.nextAt = performance.now() + effect.min + Math.random() * (effect.max - effect.min)
  airport.classList.add(effect.className)
  if (effect.className === 'has-button-shine' && !buttonArrowPlayed) {
    buttonArrowPlayed = true
    airport.classList.add('first-button-shine')
  }
  accentEndTimer = window.setTimeout(() => {
    airport.classList.remove(effect.className)
    airport.classList.remove('first-button-shine')
    activeAccent = undefined
    if (initialAccent < accents.length) initialAccent += 1
    scheduleAccent()
  }, effect.duration)
}

function settleBoard() {
  window.clearInterval(flipTimer)
  airport.classList.remove('flipping')
  flipTexts.forEach(text => { text.textContent = text.dataset.final })
  introComplete = true
  startLive()
}

function revealTicket() {
  if (airport.classList.contains('ticket-visible')) return
  issuing = true
  airport.classList.add('ticket-visible', 'ticket-issuing')
  settleBoard()
  ticketLayer.inert = false
  ticketLayer.removeAttribute('aria-hidden')
  ticketTrigger.setAttribute('aria-expanded', 'true')
  board.inert = true
  boardButton.setAttribute('aria-disabled', 'true')
  ticket.setAttribute('aria-busy', 'true')
  scanStatus.textContent = 'ISSUING YOUR BOARDING PASS…'
  // Follow the rendered animation instead of cutting it off with a wall-clock timer.
  const entrance = ticket.getAnimations().find(animation => animation.animationName === 'ticket-settle')
  if (!reducedMotion.matches && entrance) {
    entrance.finished.then(finishIssuingTicket, finishIssuingTicket)
  } else {
    ticketStep(finishIssuingTicket, 0)
  }
}

function finishIssuingTicket() {
  if (!issuing) return
  issuing = false
  airport.classList.remove('ticket-issuing')
  boardButton.removeAttribute('aria-disabled')
  ticket.setAttribute('aria-busy', 'false')
  scanStatus.textContent = 'YOU ARE INVITED. WELCOME ABOARD.'
  startLive()
  boardButton.focus({ preventScroll: true })
}

function ticketStep(callback, delay) {
  const timer = window.setTimeout(() => {
    ticketTimers.delete(timer)
    callback()
  }, delay)
  ticketTimers.add(timer)
}

function cancelTicketTimers() {
  ticketTimers.forEach(timer => window.clearTimeout(timer))
  ticketTimers.clear()
}

function resetTicketFlow() {
  cancelTicketTimers()
  issuing = false
  scanning = false
  airport.classList.remove('ticket-issuing', 'scanning', 'scan-complete', 'stub-detached', 'leaving')
  airport.removeAttribute('aria-busy')
  ticket.setAttribute('aria-busy', 'false')
  boardButton.removeAttribute('aria-disabled')
  scanStatus.textContent = 'YOU ARE INVITED. WELCOME ABOARD.'
}

function completeScan() {
  airport.classList.add('scan-complete')
  ticket.setAttribute('aria-busy', 'false')
  scanStatus.textContent = '✓ BOARDING CONFIRMED. WELCOME ABOARD!'
  if (reducedMotion.matches) {
    ticketStep(() => window.location.assign(boardButton.href), 200)
    return
  }
  // Let the check finish drawing before detaching the paper stub.
  ticketStep(() => {
    airport.classList.add('stub-detached')
    ticketStep(() => {
      airport.classList.add('leaving')
      airport.setAttribute('aria-busy', 'true')
      ticketStep(() => window.location.assign(boardButton.href), 400)
    }, 300)
  }, 600)
}

function startIntro() {
  if (reducedMotion.matches) {
    settleBoard()
    return
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const start = performance.now()
  airport.classList.add('flipping')
  flipTimer = window.setInterval(() => {
    const elapsed = performance.now() - start
    flipTexts.forEach((text, row) => {
      const final = text.dataset.final
      // Each row settles in sequence while waiting for the guest to request a ticket.
      const revealed = Math.max(0, (elapsed - row * 250 - 250) / 110)
      text.textContent = [...final].map((letter, index) => {
        if (letter === ' ' || index < revealed) return letter
        return alphabet[Math.floor(Math.random() * alphabet.length)]
      }).join('')
    })
    if (elapsed > 3700) settleBoard()
  }, 80)
}

ticketTrigger.addEventListener('click', revealTicket)

function alignScanToBarcode() {
  // Layout offsets stay accurate while the ticket rotates or scales during entry.
  let target = barcode.offsetHeight / 2
  let element = barcode
  while (element && element !== ticket) {
    target += element.offsetTop
    element = element.offsetParent
  }
  ticket.style.setProperty('--scan-barcode-y', `${target}px`)
}

const scanLayout = new ResizeObserver(alignScanToBarcode)
scanLayout.observe(ticket)
scanLayout.observe(barcode)

boardButton.addEventListener('click', event => {
  event.preventDefault()
  if (scanning || issuing || !airport.classList.contains('ticket-visible')) return
  scanning = true
  settleBoard()
  alignScanToBarcode()
  boardButton.setAttribute('aria-disabled', 'true')
  ticket.setAttribute('aria-busy', 'true')
  airport.classList.add('scanning')
  scanStatus.textContent = 'SCANNING BOARDING PASS…'
  ticketStep(completeScan, reducedMotion.matches ? 0 : 1700)
})

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) settleBoard()
  else startLive()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!introComplete) settleBoard()
    stopLive()
  } else {
    startLive()
  }
})
window.addEventListener('pagehide', () => {
  stopLive()
  cancelTicketTimers()
})
window.addEventListener('pageshow', event => {
  if (event.persisted) resetTicketFlow()
  startLive()
})
startLive()
startIntro()
