import { useRef, useEffect, useCallback } from 'react'
import type { TimeSeriesData } from '@/types'

interface WaveformCanvasProps {
  data: TimeSeriesData | null
  color?: string
  label?: string
  yAxisLabel?: string
  gridColor?: string
  bgColor?: string
}

export default function WaveformCanvas({
  data,
  color = '#00E5A0',
  label = '',
  yAxisLabel = '',
  gridColor = 'rgba(27, 58, 92, 0.5)',
  bgColor = '#0D1B2A',
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef(0)
  const scaleRef = useRef(1)
  const isDraggingRef = useRef(false)
  const lastXRef = useRef(0)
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
    const padding = { top: 30, right: 20, bottom: 40, left: 60 }
    const plotW = w - padding.left - padding.right
    const plotH = h - padding.top - padding.bottom

    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = gridColor
    ctx.lineWidth = 0.5
    const gridCountX = 10
    const gridCountY = 8
    for (let i = 0; i <= gridCountX; i++) {
      const x = padding.left + (plotW / gridCountX) * i
      ctx.beginPath()
      ctx.moveTo(x, padding.top)
      ctx.lineTo(x, padding.top + plotH)
      ctx.stroke()
    }
    for (let i = 0; i <= gridCountY; i++) {
      const y = padding.top + (plotH / gridCountY) * i
      ctx.beginPath()
      ctx.moveTo(padding.left, y)
      ctx.lineTo(padding.left + plotW, y)
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(27, 58, 92, 0.8)'
    ctx.lineWidth = 1
    ctx.strokeRect(padding.left, padding.top, plotW, plotH)

    if (!data || data.time.length === 0) {
      ctx.fillStyle = '#4A6A8A'
      ctx.font = '14px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillText(label || 'No data', w / 2, h / 2)
      return
    }

    const offset = offsetRef.current
    const scale = scaleRef.current

    const timeMin = data.time[0]
    const timeMax = data.time[data.time.length - 1]
    const timeRange = timeMax - timeMin

    const visibleRange = timeRange / scale
    const visibleStart = timeMin + offset * (timeRange - visibleRange)
    const visibleEnd = visibleStart + visibleRange

    let ampMin = Infinity
    let ampMax = -Infinity
    for (let i = 0; i < data.amplitude.length; i++) {
      if (data.time[i] >= visibleStart && data.time[i] <= visibleEnd) {
        if (data.amplitude[i] < ampMin) ampMin = data.amplitude[i]
        if (data.amplitude[i] > ampMax) ampMax = data.amplitude[i]
      }
    }
    const ampRange = ampMax - ampMin || 1
    const ampPad = ampRange * 0.1
    ampMin -= ampPad
    ampMax += ampPad

    const drawCount = Math.floor(data.time.length * drawProgressRef.current)

    ctx.save()
    ctx.beginPath()
    ctx.rect(padding.left, padding.top, plotW, plotH)
    ctx.clip()

    ctx.strokeStyle = color
    ctx.lineWidth = 1.2
    ctx.shadowColor = color
    ctx.shadowBlur = 3
    ctx.beginPath()

    let started = false
    for (let i = 0; i < drawCount && i < data.time.length; i++) {
      const t = data.time[i]
      if (t < visibleStart || t > visibleEnd) continue
      const x = padding.left + ((t - visibleStart) / visibleRange) * plotW
      const y = padding.top + plotH - ((data.amplitude[i] - ampMin) / (ampMax - ampMin)) * plotH
      if (!started) {
        ctx.moveTo(x, y)
        started = true
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()
    ctx.restore()

    ctx.shadowBlur = 0

    ctx.fillStyle = '#6B8AAB'
    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    for (let i = 0; i <= gridCountX; i++) {
      const x = padding.left + (plotW / gridCountX) * i
      const t = visibleStart + (visibleRange / gridCountX) * i
      ctx.fillText(t.toFixed(4), x, h - padding.bottom + 20)
    }

    ctx.textAlign = 'right'
    for (let i = 0; i <= gridCountY; i++) {
      const y = padding.top + (plotH / gridCountY) * i
      const a = ampMax - ((ampMax - ampMin) / gridCountY) * i
      ctx.fillText(a.toFixed(2), padding.left - 8, y + 4)
    }

    ctx.fillStyle = '#8AAFCF'
    ctx.font = '12px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('Time (s)', w / 2, h - 4)

    if (yAxisLabel) {
      ctx.save()
      ctx.translate(14, h / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.textAlign = 'center'
      ctx.fillText(yAxisLabel, 0, 0)
      ctx.restore()
    }

    if (label) {
      ctx.fillStyle = color
      ctx.font = 'bold 13px "JetBrains Mono", monospace'
      ctx.textAlign = 'left'
      ctx.fillText(label, padding.left + 8, padding.top + 18)
    }
  }, [data, color, label, yAxisLabel, gridColor, bgColor])

  useEffect(() => {
    if (!data) return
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
  }, [data, draw])

  useEffect(() => {
    const handleResize = () => draw()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [draw])

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      scaleRef.current = Math.max(1, Math.min(50, scaleRef.current * delta))
      draw()
    },
    [draw]
  )

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDraggingRef.current = true
    lastXRef.current = e.clientX
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDraggingRef.current) return
      const dx = e.clientX - lastXRef.current
      lastXRef.current = e.clientX
      const container = containerRef.current
      if (!container) return
      const plotW = container.getBoundingClientRect().width - 80
      offsetRef.current -= (dx / plotW) / scaleRef.current
      offsetRef.current = Math.max(0, Math.min(1, offsetRef.current))
      draw()
    },
    [draw]
  )

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false
  }, [])

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full rounded-lg overflow-hidden border border-[#1B3A5C]"
      style={{ minHeight: '200px' }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  )
}
