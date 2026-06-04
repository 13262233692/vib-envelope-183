import { useRef, useEffect, useCallback } from 'react'
import type { FrequencyDomainData, CharacteristicFrequencies, MatchedPeak } from '@/types'

interface EnvelopeSpectrumCanvasProps {
  data: FrequencyDomainData | null
  charFreqs: CharacteristicFrequencies | null
  matchedPeaks: MatchedPeak[]
}

const FAULT_COLORS: Record<string, string> = {
  bpfi: '#FF4D6A',
  bpfo: '#FF9F43',
  bsf: '#4DA6FF',
  ftf: '#A855F7',
}

const FAULT_LABELS: Record<string, string> = {
  bpfi: 'BPFI',
  bpfo: 'BPFO',
  bsf: 'BSF',
  ftf: 'FTF',
}

export default function EnvelopeSpectrumCanvas({
  data,
  charFreqs,
  matchedPeaks,
}: EnvelopeSpectrumCanvasProps) {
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

    ctx.fillStyle = '#0D1B2A'
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(27, 58, 92, 0.5)'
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

    if (!data || data.frequency.length === 0) {
      ctx.fillStyle = '#4A6A8A'
      ctx.font = '14px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillText('No spectrum data', w / 2, h / 2)
      return
    }

    const offset = offsetRef.current
    const scale = scaleRef.current

    const freqMin = data.frequency[0]
    const freqMax = data.frequency[data.frequency.length - 1]
    const freqRange = freqMax - freqMin

    const visibleRange = freqRange / scale
    const visibleStart = freqMin + offset * (freqRange - visibleRange)
    const visibleEnd = visibleStart + visibleRange

    let magMax = 0
    for (let i = 0; i < data.magnitude.length; i++) {
      if (data.frequency[i] >= visibleStart && data.frequency[i] <= visibleEnd) {
        if (data.magnitude[i] > magMax) magMax = data.magnitude[i]
      }
    }
    magMax = magMax || 1

    const drawCount = Math.floor(data.frequency.length * drawProgressRef.current)

    ctx.save()
    ctx.beginPath()
    ctx.rect(padding.left, padding.top, plotW, plotH)
    ctx.clip()

    ctx.strokeStyle = '#00E5A0'
    ctx.lineWidth = 1.2
    ctx.shadowColor = '#00E5A0'
    ctx.shadowBlur = 2
    ctx.beginPath()

    let started = false
    for (let i = 0; i < drawCount && i < data.frequency.length; i++) {
      const f = data.frequency[i]
      if (f < visibleStart || f > visibleEnd) continue
      const x = padding.left + ((f - visibleStart) / visibleRange) * plotW
      const y = padding.top + plotH - (data.magnitude[i] / magMax) * plotH
      if (!started) {
        ctx.moveTo(x, y)
        started = true
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()
    ctx.shadowBlur = 0

    if (charFreqs) {
      const freqs = charFreqs as unknown as Record<string, number>
      for (const [faultType, baseFreq] of Object.entries(freqs)) {
        const clr = FAULT_COLORS[faultType] || '#FFFFFF'
        for (let harmonic = 1; harmonic <= 5; harmonic++) {
          const f = baseFreq * harmonic
          if (f < visibleStart || f > visibleEnd) continue
          const x = padding.left + ((f - visibleStart) / visibleRange) * plotW

          ctx.strokeStyle = clr
          ctx.lineWidth = 1.5
          ctx.shadowColor = clr
          ctx.shadowBlur = 6
          ctx.setLineDash([6, 4])
          ctx.beginPath()
          ctx.moveTo(x, padding.top)
          ctx.lineTo(x, padding.top + plotH)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.shadowBlur = 0

          const matched = matchedPeaks.find(
            (p) => p.type === faultType && p.harmonic === harmonic
          )

          ctx.fillStyle = clr
          ctx.font = '10px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          const label = `${FAULT_LABELS[faultType] || faultType}${harmonic}x`
          ctx.fillText(label, x, padding.top + 14 + (harmonic % 2) * 12)

          if (matched) {
            const py =
              padding.top + plotH - (matched.magnitude / magMax) * plotH
            ctx.beginPath()
            ctx.arc(x, py, 5, 0, Math.PI * 2)
            ctx.fillStyle = clr
            ctx.fill()
            ctx.strokeStyle = '#FFFFFF'
            ctx.lineWidth = 1.5
            ctx.stroke()

            ctx.fillStyle = '#FFFFFF'
            ctx.font = '9px "JetBrains Mono", monospace'
            ctx.textAlign = 'left'
            ctx.fillText(`${matched.freq.toFixed(1)}Hz`, x + 8, py - 4)
          }
        }
      }
    }

    ctx.restore()

    ctx.fillStyle = '#6B8AAB'
    ctx.font = '11px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    for (let i = 0; i <= gridCountX; i++) {
      const x = padding.left + (plotW / gridCountX) * i
      const f = visibleStart + (visibleRange / gridCountX) * i
      ctx.fillText(f.toFixed(0), x, h - padding.bottom + 20)
    }

    ctx.textAlign = 'right'
    for (let i = 0; i <= gridCountY; i++) {
      const y = padding.top + (plotH / gridCountY) * i
      const m = magMax - (magMax / gridCountY) * i
      ctx.fillText(m.toFixed(4), padding.left - 8, y + 4)
    }

    ctx.fillStyle = '#8AAFCF'
    ctx.font = '12px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('Frequency (Hz)', w / 2, h - 4)

    ctx.save()
    ctx.translate(14, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.fillText('Magnitude', 0, 0)
    ctx.restore()

    ctx.fillStyle = '#00E5A0'
    ctx.font = 'bold 13px "JetBrains Mono", monospace'
    ctx.textAlign = 'left'
    ctx.fillText('Envelope Spectrum', padding.left + 8, padding.top + 18)
  }, [data, charFreqs, matchedPeaks])

  useEffect(() => {
    if (!data) return
    drawProgressRef.current = 0
    const start = performance.now()
    const duration = 1000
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
  }, [data, charFreqs, matchedPeaks, draw])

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
      style={{ minHeight: '220px' }}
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
