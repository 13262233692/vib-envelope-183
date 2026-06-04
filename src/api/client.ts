const API_BASE = 'http://localhost:5001'

import type { UploadResult, AnalysisResult, BearingPreset, AnalyzeRequest } from '@/types'

export async function fetchBearingPresets(): Promise<BearingPreset[]> {
  const res = await fetch(`${API_BASE}/api/bearing-presets`)
  if (!res.ok) throw new Error('Failed to fetch bearing presets')
  return res.json()
}

export async function uploadCsv(file: File): Promise<UploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Upload failed' }))
    throw new Error(err.error || 'Upload failed')
  }
  return res.json()
}

export async function analyzeSignal(req: AnalyzeRequest): Promise<AnalysisResult> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Analysis failed' }))
    throw new Error(err.error || 'Analysis failed')
  }
  return res.json()
}
