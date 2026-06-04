import { useStore } from '@/store/useStore'
import type { SeverityLevel, MatchedPeak } from '@/types'

const FAULT_LABELS: Record<string, string> = {
  bpfi: '内圈故障频率',
  bpfo: '外圈故障频率',
  bsf: '滚珠故障频率',
  ftf: '保持架故障频率',
  imbalance: '不平衡',
  misalignment: '不对中',
  looseness: '松动',
}

const FAULT_COLORS: Record<string, string> = {
  bpfi: '#FF4D6A',
  bpfo: '#FF9F43',
  bsf: '#4DA6FF',
  ftf: '#A855F7',
  imbalance: '#F0506A',
  misalignment: '#FFB74D',
  looseness: '#81C784',
}

const SEVERITY_CONFIG: Record<SeverityLevel, { label: string; color: string; bg: string }> = {
  normal: { label: '正常', color: '#00E5A0', bg: 'rgba(0,229,160,0.1)' },
  warning: { label: '警告', color: '#FF9F43', bg: 'rgba(255,159,67,0.1)' },
  danger: { label: '危险', color: '#FF4D6A', bg: 'rgba(255,77,106,0.1)' },
}

export default function ResultPanel() {
  const { analysisResult } = useStore()

  if (!analysisResult) return null

  const { characteristicFreqs, matchedPeaks, faultAssessment } = analysisResult

  const groupedPeaks: Record<string, MatchedPeak[]> = {}
  for (const peak of matchedPeaks) {
    if (!groupedPeaks[peak.type]) groupedPeaks[peak.type] = []
    groupedPeaks[peak.type].push(peak)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
          特征频率
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(characteristicFreqs).map(([key, freq]) => (
            <div
              key={key}
              className="bg-[#0D1B2A] border border-[#1B3A5C] rounded-lg p-2 text-center"
            >
              <div
                className="text-[10px] uppercase tracking-wide mb-1"
                style={{ color: FAULT_COLORS[key] || '#8AAFCF' }}
              >
                {key}
              </div>
              <div className="text-sm font-mono text-[#C8D8E8]">{freq} Hz</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
          故障评估
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(faultAssessment).map(([key, severity]) => {
            const faultType = key.replace('Severity', '')
            const config = SEVERITY_CONFIG[severity as SeverityLevel]
            const peaks = groupedPeaks[faultType] || []
            return (
              <div
                key={key}
                className="border rounded-lg p-2.5"
                style={{
                  borderColor: config.color + '40',
                  backgroundColor: config.bg,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className="text-[10px] uppercase tracking-wide font-semibold"
                    style={{ color: FAULT_COLORS[faultType] }}
                  >
                    {FAULT_LABELS[faultType] || faultType}
                  </span>
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                    style={{ color: config.color, backgroundColor: config.color + '20' }}
                  >
                    {config.label}
                  </span>
                </div>
                <div className="text-[10px] text-[#6B8AAB]">
                  {peaks.length > 0
                    ? `匹配 ${peaks.length} 个谐波: ${peaks.map((p) => `${p.harmonic}x`).join(', ')}`
                    : '未检测到显著峰值'}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {analysisResult.isMultiChannel && analysisResult.rotorAssessment && (
        <div className="space-y-2">
          <div className="text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
            转子故障评估
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['imbalanceSeverity', 'misalignmentSeverity', 'loosenessSeverity'].map((key) => {
              const faultType = key.replace('Severity', '')
              const severity = (analysisResult.rotorAssessment as any)[key] as SeverityLevel
              const config = SEVERITY_CONFIG[severity]
              return (
                <div
                  key={key}
                  className="border rounded-lg p-2.5"
                  style={{
                    borderColor: config.color + '40',
                    backgroundColor: config.bg,
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="text-[9px] uppercase tracking-wide font-semibold"
                      style={{ color: FAULT_COLORS[faultType] }}
                    >
                      {FAULT_LABELS[faultType] || faultType}
                    </span>
                    <span
                      className="text-[9px] font-bold px-1 py-0.5 rounded"
                      style={{ color: config.color, backgroundColor: config.color + '20' }}
                    >
                      {config.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {analysisResult.rotorAssessment.rotorSummary && (
            <div className="bg-[#0D1B2A] border border-[#1B3A5C] rounded-lg p-2.5 space-y-1">
              <div className="text-[10px] text-[#6B8AAB]">
                主频率分量: <span className="text-[#00E5A0] font-mono">{analysisResult.rotorAssessment.rotorSummary.dominantComponent}</span>
              </div>
              <div className="text-[10px] text-[#6B8AAB]">
                轨迹形状: <span className="text-[#C8D8E8] font-mono">{analysisResult.rotorAssessment.rotorSummary.orbitShape}</span>
              </div>
              {analysisResult.rotorAssessment.rotorSummary.likelyFault.length > 0 && (
                <div className="text-[10px] text-[#6B8AAB]">
                  可能故障:{' '}
                  <span className="text-[#FF9F43] font-mono">
                    {analysisResult.rotorAssessment.rotorSummary.likelyFault.join('、')}
                  </span>
                </div>
              )}
            </div>
          )}

          {analysisResult.rotorAnalysis && (
            <div className="grid grid-cols-4 gap-1.5">
              <div className="bg-[#0D1B2A]/80 border border-[#1B3A5C] rounded p-2 text-center">
                <div className="text-[8px] text-[#6B8AAB]">1x幅值</div>
                <div className="text-[10px] font-mono text-[#C8D8E8]">
                  {analysisResult.rotorAnalysis.amplitude1x.toFixed(4)}
                </div>
              </div>
              <div className="bg-[#0D1B2A]/80 border border-[#1B3A5C] rounded p-2 text-center">
                <div className="text-[8px] text-[#6B8AAB]">2x/1x比</div>
                <div className="text-[10px] font-mono text-[#C8D8E8]">
                  {analysisResult.rotorAnalysis.ratio_2x_1x.toFixed(3)}
                </div>
              </div>
              <div className="bg-[#0D1B2A]/80 border border-[#1B3A5C] rounded p-2 text-center">
                <div className="text-[8px] text-[#6B8AAB]">轴比</div>
                <div className="text-[10px] font-mono text-[#C8D8E8]">
                  {analysisResult.rotorAnalysis.ellipseFit.axisRatio.toFixed(2)}
                </div>
              </div>
              <div className="bg-[#0D1B2A]/80 border border-[#1B3A5C] rounded p-2 text-center">
                <div className="text-[8px] text-[#6B8AAB]">倾角</div>
                <div className="text-[10px] font-mono text-[#C8D8E8]">
                  {analysisResult.rotorAnalysis.ellipseFit.angle.toFixed(0)}°
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {analysisResult.isMultiChannel && analysisResult.channelCorrelation && (
        <div className="bg-[#0D1B2A] border border-[#1B3A5C] rounded-lg p-2.5 space-y-1">
          <div className="text-xs font-semibold text-[#8AAFCF] uppercase tracking-wider mb-1">
            通道相关性
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <div>
              <span className="text-[#6B8AAB]">相关系数: </span>
              <span className="text-[#C8D8E8] font-mono">
                {analysisResult.channelCorrelation.correlationCoeff}
              </span>
            </div>
            <div>
              <span className="text-[#6B8AAB]">互相关: </span>
              <span className="text-[#C8D8E8] font-mono">
                {analysisResult.channelCorrelation.maxCrossCorrelation}
              </span>
            </div>
            <div>
              <span className="text-[#6B8AAB]">时差: </span>
              <span className="text-[#C8D8E8] font-mono">
                {analysisResult.channelCorrelation.timeLagMs}ms
              </span>
            </div>
          </div>
        </div>
      )}

      {matchedPeaks.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
            匹配峰值
          </div>
          <div className="bg-[#0D1B2A] border border-[#1B3A5C] rounded-lg overflow-hidden">
            <table className="w-full text-[10px]">
              <thead>
                <tr className="border-b border-[#1B3A5C]">
                  <th className="text-left text-[#6B8AAB] p-2 uppercase tracking-wide">类型</th>
                  <th className="text-left text-[#6B8AAB] p-2 uppercase tracking-wide">谐波</th>
                  <th className="text-right text-[#6B8AAB] p-2 uppercase tracking-wide">频率Hz</th>
                  <th className="text-right text-[#6B8AAB] p-2 uppercase tracking-wide">幅值</th>
                </tr>
              </thead>
              <tbody>
                {matchedPeaks.slice(0, 20).map((peak, i) => (
                  <tr key={i} className="border-b border-[#1B3A5C]/50 hover:bg-[#1B3A5C]/20">
                    <td className="p-2 font-mono" style={{ color: FAULT_COLORS[peak.type] }}>
                      {peak.type.toUpperCase()}
                    </td>
                    <td className="p-2 text-[#C8D8E8]">{peak.harmonic}x</td>
                    <td className="p-2 text-right text-[#C8D8E8] font-mono">
                      {peak.freq.toFixed(1)}
                    </td>
                    <td className="p-2 text-right text-[#C8D8E8] font-mono">
                      {peak.magnitude.toFixed(6)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-[#0D1B2A] border border-[#1B3A5C] rounded-lg p-2.5">
        <div className="text-[10px] text-[#6B8AAB]">
          采样率: <span className="text-[#C8D8E8] font-mono">{analysisResult.sampleRate} Hz</span>
        </div>
        <div className="text-[10px] text-[#6B8AAB] mt-1">
          峰值匹配数: <span className="text-[#C8D8E8] font-mono">{matchedPeaks.length}</span>
        </div>
      </div>
    </div>
  )
}
