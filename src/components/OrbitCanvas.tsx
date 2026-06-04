import { useRef, useEffect, useCallback } from 'react'
import type { RotorAnalysis } from '@/types'

interface OrbitCanvasProps {
  rotorAnalysis: RotorAnalysis | null
}

export default function OrbitCanvas({ rotorAnalysis }: OrbitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const animFrameRef = useRef<number>(0)
  const drawProgressRef = useRef(1)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const dpr = window.devicePixelRatio || 1
    const rect = container.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    canvas.style.width = `${rect.width}px`
    canvas.style.height = `${rect.height}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)

    const w = rect.width
    const h = rect.height
    const padding = { top: 30, right: 20, bottom: 50, left: 60 }
    const plotW = w - padding.left - padding.right
    const plotH = h - padding.top - padding.bottom
    const plotSize = Math.min(plotW, plotH)
    const offsetX = padding.left + (plotW - plotSize) / 2
    const offsetY = padding.top + (plotH - plotSize) / 2

    ctx.fillStyle = '#0D1B2A'
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(27, 58, 92, 0.5)'
    ctx.lineWidth = 0.5
    const gridCount = 8
    for (let i = 0; i <= gridCount; i++) {
      const pos = (plotSize / gridCount) * i
      ctx.beginPath()
      ctx.moveTo(offsetX + pos, offsetY)
      ctx.lineTo(offsetX + pos, offsetY + plotSize)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(offsetX, offsetY + pos)
      ctx.lineTo(offsetX + plotSize, offsetY + pos)
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(0, 229, 160, 0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(offsetX, offsetY + plotSize / 2)
    ctx.lineTo(offsetX + plotSize, offsetY + plotSize / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(offsetX + plotSize / 2, offsetY)
    ctx.lineTo(offsetX + plotSize / 2, offsetY + plotSize)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(27, 58, 92, 0.8)'
    ctx.lineWidth = 1
    ctx.strokeRect(offsetX, offsetY, plotSize, plotSize)

    if (!rotorAnalysis) {
      ctx.fillStyle = '#4A6A8A'
      ctx.font = '14px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillText('No orbit data', w / 2, h / 2)
      return
    }

    const { orbitalTrajectory, ellipseFit } = rotorAnalysis

    const xVals = orbitalTrajectory.x
    const yVals = orbitalTrajectory.y
    const n = Math.min(xVals.length, yVals.length)
    const drawCount = Math.floor(n * drawProgressRef.current)

    if (n === 0) return

    const xMin = Math.min(...xVals)
    const xMax = Math.max(...xVals)
    const yMin = Math.min(...yVals)
    const yMax = Math.max(...yVals)
    const dataMax = Math.max(Math.abs(xMin), Math.abs(xMax), Math.abs(yMin), Math.abs(yMax)) * 1.1

    const toCanvasX = (x: number) => offsetX + ((x + dataMax) / (2 * dataMax)) * plotSize
    const toCanvasY = (y: number) => offsetY + plotSize - ((y + dataMax) / (2 * dataMax)) * plotSize

    ctx.save()
    ctx.beginPath()
    ctx.rect(offsetX, offsetY, plotSize, plotSize)
    ctx.clip()

    if (drawProgressRef.current >= 1 && ellipseFit) {
      ctx.strokeStyle = '#FF9F43'
      ctx.lineWidth = 2
      ctx.setLineDash([8, 4])
      ctx.shadowColor = '#FF9F43'
      ctx.shadowBlur = 8
      ctx.beginPath()
      for (let i = 0; i < ellipseFit.ellipseX.length; i++) {
        const ex = toCanvasX(ellipseFit.ellipseX[i])
        const ey = toCanvasY(ellipseFit.ellipseY[i])
        if (i === 0) ctx.moveTo(ex, ey)
        else ctx.lineTo(ex, ey)
      }
      ctx.closePath()
      ctx.stroke()
      ctx.setLineDash([])
      ctx.shadowBlur = 0

      const cx = toCanvasX(ellipseFit.centerX)
      const cy = toCanvasY(ellipseFit.centerY)
      ctx.fillStyle = '#FF9F43'
      ctx.beginPath()
      ctx.arc(cx, cy, 4, 0, Math.PI * 2)
      ctx.fill()

      const angleRad = (ellipseFit.angle * Math.PI) / 180
      const majorLen = ellipseFit.majorAxis / dataMax * plotSize / 2
      const minorLen = ellipseFit.minorAxis / dataMax * plotSize / 2

      ctx.strokeStyle = 'rgba(255, 159, 67, 0.6)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx - majorLen * Math.cos(angleRad), cy + majorLen * Math.sin(angleRad))
      ctx.lineTo(cx + majorLen * Math.cos(angleRad), cy - majorLen * Math.sin(angleRad))
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(
        cx - minorLen * Math.cos(angleRad + Math.PI / 2),
        cy + minorLen * Math.sin(angleRad + Math.PI / 2)
      )
      ctx.lineTo(
        cx + minorLen * Math.cos(angleRad + Math.PI / 2),
        cy - minorLen * Math.sin(angleRad + Math.PI / 2)
      )
      ctx.stroke()
    }

    if (drawCount > 0) {
      ctx.strokeStyle = 'rgba(0, 229, 160, 0.8)'
      ctx.lineWidth = 1.2
      ctx.shadowColor = '#00E5A0'
      ctx.shadowBlur = 4
      ctx.beginPath()
      for (let i = 0; i < drawCount; i++) {
        const px = toCanvasX(xVals[i])
        const py = toCanvasY(yVals[i])
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    if (drawProgressRef.current >= 1 && drawCount > 0) {
      const startX = toCanvasX(xVals[0])
      const startY = toCanvasY(yVals[0])
      const endX = toCanvasX(xVals[drawCount - 1])
      const endY = toCanvasY(yVals[drawCount - 1])

      ctx.fillStyle = '#00E5A0'
      ctx.beginPath()
      ctx.arc(startX, startY, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.fillStyle = '#FF4D6A'
      ctx.beginPath()
      ctx.arc(endX, endY, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    ctx.restore()

    ctx.fillStyle = '#6B8AAB'
    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    const tickCount = 5
    for (let i = 0; i <= tickCount; i++) {
      const dataVal = -dataMax + (2 * dataMax * i) / tickCount
      const xPos = offsetX + (plotSize * i) / tickCount
      const yPos = offsetY + plotSize - (plotSize * i) / tickCount
      ctx.fillText(dataVal.toFixed(2), xPos, h - padding.bottom + 20)
      ctx.fillText((-dataVal).toFixed(2), padding.left - 8, yPos + 4)
    }

    ctx.fillStyle = '#8AAFCF'
    ctx.font = '12px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('Horizontal (g)', w / 2, h - 4)

    ctx.save()
    ctx.translate(14, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Vertical (g)', 0, 0)
    ctx.restore()

    ctx.fillStyle = '#00E5A0'
    ctx.font = 'bold 13px "JetBrains Mono", monospace'
    ctx.textAlign = 'left'
    ctx.fillText('轴心轨迹', offsetX + 8, offsetY + 18)

    if (ellipseFit && drawProgressRef.current >= 1) {
      ctx.fillStyle = '#6B8AAB'
      ctx.font = '10px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      const infoY = offsetY + 18
      ctx.fillText(`轴比: ${ellipseFit.axisRatio.toFixed(2)}`, offsetX + plotSize - 8, infoY)
      ctx.fillText(`倾角: ${ellipseFit.angle.toFixed(1)}°`, offsetX + plotSize - 8, infoY + 14)
    }

    ctx.fillStyle = '#6B8AAB'
    ctx.font = '10px "JetBrains Mono", monospace'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#00E5A0'
    ctx.fillText('● 起点', offsetX + 8, h - 20)
    ctx.fillStyle = '#FF4D6A'
    ctx.fillText('● 终点', offsetX + 70, h - 20)
    ctx.fillStyle = '#FF9F43'
    ctx.fillText('—— 拟合椭圆', offsetX + 130, h - 20)
  }, [rotorAnalysis])

  useEffect(() => {
    if (!rotorAnalysis) {
      drawProgressRef.current = 1
      draw()
      return
    }
    drawProgressRef.current = 0
    const start = performance.now()
    const duration = 800
    const animate = (now: number) => {
      const elapsed = now - start
      drawProgressRef.current = Math.min(elapsed / duration, 1)
      draw()
      if (drawProgressRef.current < 1) {
        animFrameRef.current = requestAnimationFrame(animate)
      }
    }
    animFrameRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [rotorAnalysis, draw])

  useEffect(() => {
    const handleResize = () => draw()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [draw])

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full rounded-lg overflow-hidden border border-[#1B3A5C]"
      style={{ minHeight: '220px' }}
    >
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  )
}
