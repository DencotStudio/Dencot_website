import { useEffect, useRef } from 'react'
import gsap from 'gsap'

export default function CustomCursor() {
  const rootRef = useRef(null)
  const ringRef = useRef(null)
  const dotRef = useRef(null)
  const lightRef = useRef(null)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    if (!fine) return undefined

    document.documentElement.classList.add('has-cursor')

    const pos = { x: -100, y: -100 }
    const ring = { x: -100, y: -100 }
    const light = { x: -100, y: -100 }
    let scale = 0.46
    let targetScale = 0.46
    let visible = false
    let hot = false

    const onMove = (e) => {
      pos.x = e.clientX
      pos.y = e.clientY
      if (!visible) {
        visible = true
        if (rootRef.current) rootRef.current.style.opacity = '1'
        if (lightRef.current) lightRef.current.style.opacity = '0.55'
      }
    }

    const onOver = (e) => {
      const target = e.target.closest(
        'a, button, summary, input, textarea, select, .stack-card, .cell, .row',
      )
      const nextHot = Boolean(target)
      targetScale = nextHot ? 1 : 0.46
      if (nextHot !== hot) {
        hot = nextHot
        rootRef.current?.classList.toggle('is-hot', hot)
      }
    }

    const onLeave = () => {
      visible = false
      if (rootRef.current) rootRef.current.style.opacity = '0'
      if (lightRef.current) lightRef.current.style.opacity = '0'
    }

    const tick = () => {
      if (!visible) return

      ring.x += (pos.x - ring.x) * 0.14
      ring.y += (pos.y - ring.y) * 0.14
      light.x += (pos.x - light.x) * 0.06
      light.y += (pos.y - light.y) * 0.06
      scale += (targetScale - scale) * 0.1

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) scale(${scale})`
      }
      if (lightRef.current) {
        lightRef.current.style.transform = `translate3d(${light.x}px, ${light.y}px, 0)`
      }
    }

    gsap.ticker.add(tick)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerleave', onLeave)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])

  return (
    <>
      <div className="cursor-light" ref={lightRef} aria-hidden="true" />
      <div className="cursor" ref={rootRef} aria-hidden="true">
        <span className="cursor-ring liquid-glass" ref={ringRef} />
        <span className="cursor-dot" ref={dotRef} />
      </div>
    </>
  )
}
