export interface TimeSeriesData {
  time: number[]
  amplitude: number[]
}

export interface FrequencyDomainData {
  frequency: number[]
  magnitude: number[]
}

export interface CharacteristicFrequencies {
  bpfi: number
  bpfo: number
  bsf: number
  ftf: number
}

export interface MatchedPeak {
  freq: number
  magnitude: number
  type: 'bpfi' | 'bpfo' | 'bsf' | 'ftf'
  harmonic: number
}

export type SeverityLevel = 'normal' | 'warning' | 'danger'

export interface FaultAssessment {
  bpfiSeverity: SeverityLevel
  bpfoSeverity: SeverityLevel
  bsfSeverity: SeverityLevel
  ftfSeverity: SeverityLevel
}

export interface AnalysisResult {
  originalWaveform: TimeSeriesData
  filteredWaveform: TimeSeriesData
  envelopeWaveform: TimeSeriesData
  envelopeSpectrum: FrequencyDomainData
  characteristicFreqs: CharacteristicFrequencies
  matchedPeaks: MatchedPeak[]
  sampleRate: number
  faultAssessment: FaultAssessment
}

export interface BearingPreset {
  name: string
  ballCount: number
  ballDiameter: number
  pitchDiameter: number
  contactAngle: number
}

export interface UploadResult {
  filename: string
  columns: string[]
  rowCount: number
  sampleData: number[][]
  suggestedTimeCol: number
  suggestedAccelCol: number
}

export interface BearingParams {
  ballCount: number
  ballDiameter: number
  pitchDiameter: number
  contactAngle: number
}

export interface FilterParams {
  lowFreq: number
  highFreq: number
  order: number
}

export type WindowType = 'hann' | 'hamming' | 'blackman' | 'bartlett' | 'none'

export interface OrbitalTrajectory {
  x: number[]
  y: number[]
  meanX: number
  meanY: number
}

export interface EllipseFit {
  centerX: number
  centerY: number
  majorAxis: number
  minorAxis: number
  axisRatio: number
  angle: number
  ellipseX: number[]
  ellipseY: number[]
}

export interface RotorAnalysis {
  rotatingFreq: number
  amplitude1x: number
  amplitude2x: number
  amplitude3x: number
  overallRms: number
  ratio_1x_overall: number
  ratio_2x_1x: number
  orbitalTrajectory: OrbitalTrajectory
  ellipseFit: EllipseFit
  avgPhaseDiff: number
}

export interface RotorAssessment {
  imbalanceSeverity: SeverityLevel
  misalignmentSeverity: SeverityLevel
  loosenessSeverity: SeverityLevel
  rotorSummary: {
    dominantComponent: string
    orbitShape: string
    likelyFault: string[]
  }
}

export interface ChannelCorrelation {
  correlationCoeff: number
  maxCrossCorrelation: number
  timeLagMs: number
}

export interface AnalyzeRequest {
  filename: string
  timeCol: number
  accelCol: number
  horizontalCol?: number
  verticalCol?: number
  rpm: number
  bearingParams: BearingParams
  filterParams: FilterParams
  window: WindowType
}

export interface AnalysisResult {
  originalWaveform: TimeSeriesData
  filteredWaveform: TimeSeriesData
  envelopeWaveform: TimeSeriesData
  envelopeSpectrum: FrequencyDomainData
  characteristicFreqs: CharacteristicFrequencies
  matchedPeaks: MatchedPeak[]
  sampleRate: number
  faultAssessment: FaultAssessment
  isMultiChannel: boolean
  horizontalWaveform?: TimeSeriesData
  verticalWaveform?: TimeSeriesData
  rotorAnalysis?: RotorAnalysis
  rotorAssessment?: RotorAssessment
  channelCorrelation?: ChannelCorrelation
  multiChannelError?: string
}
