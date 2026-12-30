// 从圣诞前后到 1 月 20 日，页首的枫叶戴一顶帽子。

const HAT = [
  ['#c9435f', 'M20 76C22 44 38 12 66 9c24-2 41 14 45 38-8-8-16-10-23-7 8 12 11 24 11 36Z'],
  ['#a02f4b', 'M88 40c-7-9-17-13-29-12 13 4 23 14 28 26 3 8 4 15 4 22h8c0-12-3-24-11-36Z'],
  ['#e8ebf4', 'M14 72c-6 5-5 17 3 20 27 5 59 5 86 0 8-3 8-15 2-20-29 5-62 5-91 0Z'],
  ['#cfd5e6', 'M12 85c1 4 3 6 5 7 27 5 59 5 86 0 3-1 5-4 6-7-30 6-67 6-97 0Z'],
  ['#e8ebf4', 'M101 53a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z'],
  ['#cfd5e6', 'M102 57a11 11 0 0 0 21-3c-5 6-14 7-21 3Z']
]

/** 从 12 月戴到 1 月 20 日。 */
const isChristmas = (now = new Date()) => now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 20)

/** 给 logo 戴上，返回摘掉它的函数。 */
export function wearHat(logo: HTMLElement | null) {
  if (!logo || !isChristmas()) return
  const paths = HAT.map(([color, path]) => `<path fill="${color}" d="${path}"/>`).join('')
  logo.insertAdjacentHTML(
    'beforeend',
    `<svg viewBox="0 0 124 100" aria-hidden="true" style="position:absolute;width:68%;right:-26%;top:-32%;overflow:visible;stroke:none;pointer-events:none;transform-origin:45% 85%;rotate:24deg;">${paths}</svg>`
  )
  const hat = logo.lastElementChild!
  hat.animate([{ translate: '0 -60%', opacity: 0 }, { translate: '0 6%', opacity: 1, offset: 0.7 }, { translate: '0 0' }], { duration: 700, easing: 'ease-in' })
  return () => hat.remove()
}
