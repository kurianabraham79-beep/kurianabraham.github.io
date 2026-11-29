import { useEffect, useRef } from 'react'
import { identity } from '../../data/site.config'
import { fibonacciSphere, isLand, latLonToVec, rotationToFaceLon } from '../../utils/geo'

/**
 * Lightweight 2D-canvas globe used when WebGL is unavailable.
 * Drawn once (and on resize) — no animation loop.
 */
export function FallbackGlobe() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      const ctx = canvas.getContext('2d')!
      ctx.scale(dpr, dpr)
      const mobile = w < 768
      const R = Math.min(w, h) * (mobile ? 0.3 : 0.3)
      const cx = mobile ? w / 2 : w * 0.69
      const cy = mobile ? h * 0.3 : h * 0.42
      const rotY = rotationToFaceLon(identity.coordinates.lon + 8)
      const tilt = 0.28
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const cosX = Math.cos(tilt)
      const sinX = Math.sin(tilt)

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cosY + z * sinY
        const z1 = -x * sinY + z * cosY
        const y2 = y * cosX - z1 * sinX
        const z2 = y * sinX + z1 * cosX
        return { x: cx + x1 * R, y: cy - y2 * R, z: z2 }
      }

      const grad = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25)
      grad.addColorStop(0, 'rgba(56,217,245,0.10)')
      grad.addColorStop(1, 'rgba(56,217,245,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2)
      ctx.fill()

      for (const p of fibonacciSphere(26000)) {
        if (!isLand(p.lat, p.lon)) continue
        const q = project(p.x, p.y, p.z)
        if (q.z < 0) continue
        const lit = Math.max(0, -p.x * 0.4 + p.y * 0.5 + 0.5)
        ctx.fillStyle = lit > 0.55 ? `rgba(255,173,66,${0.35 + q.z * 0.5})` : `rgba(56,217,245,${0.25 + q.z * 0.5})`
        ctx.fillRect(q.x, q.y, 1.4, 1.4)
      }
      const [bx, by, bz] = latLonToVec(identity.coordinates.lat, identity.coordinates.lon)
      const b = project(bx, by, bz)
      ctx.fillStyle = '#ffad42'
      ctx.beginPath()
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,173,66,0.5)'
      ctx.beginPath()
      ctx.arc(b.x, b.y, 10, 0, Math.PI * 2)
      ctx.stroke()
      ctx.font = '500 13px Manrope Variable, sans-serif'
      ctx.fillStyle = '#f2f3f4'
      ctx.fillText('Bangalore — Base', b.x + 16, b.y - 10)
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [])

  return (
    <canvas
      ref={ref}
      className="globe-canvas globe-canvas--fallback"
      role="img"
      aria-label="Globe centred on Bangalore (static view)"
    />
  )
}
