const scene = document.getElementById('scene')
const enter = document.getElementById('enter')
const direct = document.getElementById('direct')
const status = document.getElementById('status')
const wash = document.getElementById('wash')
// Support the optional shortcut as well as the scene's configured URL.
const invitationUrl = (direct?.getAttribute('href') || scene.dataset.invitationUrl || '').trim()
let running = false
let navigated = false
let fallback

if (invitationUrl) {
  direct?.removeAttribute('aria-disabled')
  status.textContent = ''
}

function clearSequence() {
  clearTimeout(fallback)
  running = false
}

function navigate() {
  if (navigated) return
  clearSequence()
  if (!invitationUrl) {
    scene.classList.remove('entering', 'reduced')
    status.textContent = '청첩장 주소를 준비 중입니다.'
    enter.disabled = false
    return
  }
  navigated = true
  // Keep the filled animation frames visible while the next page loads.
  window.location.replace(invitationUrl)
}

enter.addEventListener('click', () => {
  if (running || navigated) return
  running = true
  enter.disabled = true
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scene.classList.add('entering')
  if (reduced) scene.classList.add('reduced')
  status.textContent = invitationUrl ? '당신을 우리의 시작에 초대합니다.' : '청첩장 주소를 준비 중입니다.'
  fallback = setTimeout(navigate, reduced ? 500 : 3200)
})

wash.addEventListener('animationend', event => {
  if (running && event.target === wash && event.animationName === 'arrival') navigate()
})

direct?.addEventListener('click', event => {
  event.preventDefault()
  navigate()
})
window.addEventListener('pagehide', clearSequence)
