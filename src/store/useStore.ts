import { create } from 'zustand'
import type {
  UploadResult,
  AnalysisResult,
  BearingParams,
  FilterParams,
  BearingPreset,
  WindowType,
} from '@/types'

interface AppState {
  uploadResult: UploadResult | null
  analysisResult: AnalysisResult | null
  bearingPresets: BearingPreset[]
  selectedPresetIndex: number
  bearingParams: BearingParams
  filterParams: FilterParams
  window: WindowType
  rpm: number
  timeCol: number
  accelCol: number
  horizontalCol: number | null
  verticalCol: number | null
  isAnalyzing: boolean
  isUploading: boolean
  activeWaveformTab: 'original' | 'filtered' | 'envelope'
  activeSpectrumTab: 'envelope' | 'orbit'
  error: string | null

  setUploadResult: (result: UploadResult | null) => void
  setAnalysisResult: (result: AnalysisResult | null) => void
  setBearingPresets: (presets: BearingPreset[]) => void
  setSelectedPresetIndex: (index: number) => void
  setBearingParams: (params: Partial<BearingParams>) => void
  setFilterParams: (params: Partial<FilterParams>) => void
  setWindow: (window: WindowType) => void
  setRpm: (rpm: number) => void
  setTimeCol: (col: number) => void
  setAccelCol: (col: number) => void
  setHorizontalCol: (col: number | null) => void
  setVerticalCol: (col: number | null) => void
  setIsAnalyzing: (v: boolean) => void
  setIsUploading: (v: boolean) => void
  setActiveWaveformTab: (tab: 'original' | 'filtered' | 'envelope') => void
  setActiveSpectrumTab: (tab: 'envelope' | 'orbit') => void
  setError: (error: string | null) => void
  reset: () => void
}

const defaultBearingParams: BearingParams = {
  ballCount: 9,
  ballDiameter: 7.94,
  pitchDiameter: 33.5,
  contactAngle: 0,
}

const defaultFilterParams: FilterParams = {
  lowFreq: 500,
  highFreq: 4000,
  order: 4,
}

export const useStore = create<AppState>((set) => ({
  uploadResult: null,
  analysisResult: null,
  bearingPresets: [],
  selectedPresetIndex: -1,
  bearingParams: { ...defaultBearingParams },
  filterParams: { ...defaultFilterParams },
  window: 'hann',
  rpm: 1800,
  timeCol: 0,
  accelCol: 1,
  horizontalCol: null,
  verticalCol: null,
  isAnalyzing: false,
  isUploading: false,
  activeWaveformTab: 'original',
  activeSpectrumTab: 'envelope',
  error: null,

  setUploadResult: (result) => set({ uploadResult: result }),
  setAnalysisResult: (result) => set({ analysisResult: result }),
  setBearingPresets: (presets) => set({ bearingPresets: presets }),
  setSelectedPresetIndex: (index) =>
    set((state) => {
      if (index < 0 || index >= state.bearingPresets.length) {
        return { selectedPresetIndex: index }
      }
      const preset = state.bearingPresets[index]
      return {
        selectedPresetIndex: index,
        bearingParams: {
          ballCount: preset.ballCount,
          ballDiameter: preset.ballDiameter,
          pitchDiameter: preset.pitchDiameter,
          contactAngle: preset.contactAngle,
        },
      }
    }),
  setBearingParams: (params) =>
    set((state) => ({ bearingParams: { ...state.bearingParams, ...params } })),
  setFilterParams: (params) =>
    set((state) => ({ filterParams: { ...state.filterParams, ...params } })),
  setWindow: (window) => set({ window }),
  setRpm: (rpm) => set({ rpm }),
  setTimeCol: (col) => set({ timeCol: col }),
  setAccelCol: (col) => set({ accelCol: col }),
  setHorizontalCol: (col) => set({ horizontalCol: col }),
  setVerticalCol: (col) => set({ verticalCol: col }),
  setIsAnalyzing: (v) => set({ isAnalyzing: v }),
  setIsUploading: (v) => set({ isUploading: v }),
  setActiveWaveformTab: (tab) => set({ activeWaveformTab: tab }),
  setActiveSpectrumTab: (tab) => set({ activeSpectrumTab: tab }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      uploadResult: null,
      analysisResult: null,
      selectedPresetIndex: -1,
      bearingParams: { ...defaultBearingParams },
      filterParams: { ...defaultFilterParams },
      window: 'hann',
      rpm: 1800,
      timeCol: 0,
      accelCol: 1,
      horizontalCol: null,
      verticalCol: null,
      isAnalyzing: false,
      isUploading: false,
      activeWaveformTab: 'original',
      activeSpectrumTab: 'envelope',
      error: null,
    }),
}))
