import { useStore } from '@/store/useStore'
import ParameterPanel from '@/components/ParameterPanel'
import WaveformCanvas from '@/components/WaveformCanvas'
import EnvelopeSpectrumCanvas from '@/components/EnvelopeSpectrumCanvas'
import OrbitCanvas from '@/components/OrbitCanvas'
import ResultPanel from '@/components/ResultPanel'
import ReportPanel from '@/components/ReportPanel'
import { Activity, AlertTriangle, ServerOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function Home() {
  const {
    analysisResult,
    isAnalyzing,
    error,
    uploadResult,
    activeWaveformTab,
    setActiveWaveformTab,
    activeSpectrumTab,
    setActiveSpectrumTab,
  } = useStore()

  const [serverOnline, setServerOnline] = useState(true)

  useEffect(() => {
    fetch('http://localhost:5001/api/bearing-presets', { method: 'GET' })
      .then((res) => {
        if (res.ok) setServerOnline(true)
        else setServerOnline(false)
      })
      .catch(() => setServerOnline(false))
  }, [])

  const waveformTabs = [
    { key: 'original' as const, label: '原始波形', color: '#00E5A0' },
    { key: 'filtered' as const, label: '滤波波形', color: '#4DA6FF' },
    { key: 'envelope' as const, label: '包络波形', color: '#FF9F43' },
  ]

  const currentWaveformData = (() => {
    if (!analysisResult) return null
    if (analysisResult.isMultiChannel) {
      if (activeWaveformTab === 'filtered' && analysisResult.verticalWaveform) {
        return analysisResult.verticalWaveform
      }
      if (activeWaveformTab === 'original' && analysisResult.horizontalWaveform) {
        return analysisResult.horizontalWaveform
      }
    }
    switch (activeWaveformTab) {
      case 'filtered':
        return analysisResult.filteredWaveform
      case 'envelope':
        return analysisResult.envelopeWaveform
      default:
        return analysisResult.originalWaveform
    }
  })()

  const getCurrentWaveformLabel = () => {
    if (!analysisResult) return ''
    if (analysisResult.isMultiChannel) {
      if (activeWaveformTab === 'filtered') return '垂直方向波形'
      if (activeWaveformTab === 'original') return '水平方向波形'
    }
    return waveformTabs.find((t) => t.key === activeWaveformTab)?.label || ''
  }

  const getCurrentWaveformColor = () => {
    if (!analysisResult) return '#00E5A0'
    if (analysisResult.isMultiChannel) {
      if (activeWaveformTab === 'filtered') return '#4DA6FF'
      if (activeWaveformTab === 'original') return '#00E5A0'
    }
    return waveformTabs.find((t) => t.key === activeWaveformTab)?.color || '#00E5A0'
  }

  const currentColor = getCurrentWaveformColor()

  return (
    <div className="h-screen flex flex-col bg-[#0A1628] text-[#C8D8E8] overflow-hidden">
      <header className="flex items-center justify-between px-4 py-2.5 border-b border-[#1B3A5C] bg-[#0A1628]/90 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#00E5A0]/15 border border-[#00E5A0]/30 flex items-center justify-center">
            <Activity size={18} className="text-[#00E5A0]" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wide text-[#E0EBF5] font-['JetBrains_Mono',monospace]">
              VibEnvelope
            </h1>
            <p className="text-[9px] text-[#4A6A8A] tracking-wider uppercase">
              振动信号包络分析工具
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ReportPanel />
          <div className="flex items-center gap-1.5">
            <div
              className={`w-2 h-2 rounded-full ${
                serverOnline ? 'bg-[#00E5A0] shadow-[0_0_6px_rgba(0,229,160,0.5)]' : 'bg-[#FF4D6A]'
              }`}
            />
            <span className="text-[10px] text-[#6B8AAB]">
              {serverOnline ? '后端在线' : '后端离线'}
            </span>
            {!serverOnline && <ServerOff size={12} className="text-[#FF4D6A]" />}
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-4 mt-2 px-3 py-2 bg-[#FF4D6A]/10 border border-[#FF4D6A]/30 rounded-lg flex items-center gap-2 text-xs text-[#FF4D6A] shrink-0">
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside className="w-[280px] shrink-0 border-r border-[#1B3A5C] bg-[#0A1628]/60 overflow-y-auto p-3">
          <ParameterPanel />
        </aside>

        <main className="flex-1 flex flex-col min-w-0 p-3 gap-3 overflow-y-auto">
          {!uploadResult ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-[#0D1B2A] border border-[#1B3A5C] flex items-center justify-center">
                  <Activity size={36} className="text-[#1B3A5C]" />
                </div>
                <div>
                  <p className="text-[#6B8AAB] text-sm">上传CSV文件开始分析</p>
                  <p className="text-[#3A5A7C] text-xs mt-1">
                    支持包含时间和加速度数据的CSV文件
                  </p>
                </div>
              </div>
            </div>
          ) : isAnalyzing ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="relative w-20 h-20 mx-auto">
                  <div className="absolute inset-0 rounded-2xl border-2 border-[#00E5A0]/30 animate-ping" />
                  <div className="absolute inset-0 rounded-2xl border-2 border-[#00E5A0]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Activity size={32} className="text-[#00E5A0] animate-pulse" />
                  </div>
                </div>
                <p className="text-[#00E5A0] text-sm font-mono">正在分析信号...</p>
              </div>
            </div>
          ) : analysisResult ? (
            <>
              <div className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="flex-1 min-h-[200px] flex flex-col">
                  <div className="flex items-center gap-1 mb-1.5">
                    {waveformTabs.map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveWaveformTab(tab.key)}
                        className={`px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-wide transition-all ${
                          activeWaveformTab === tab.key
                            ? 'text-white'
                            : 'text-[#4A6A8A] hover:text-[#8AAFCF]'
                        }`}
                        style={
                          activeWaveformTab === tab.key
                            ? { backgroundColor: tab.color + '30', color: tab.color }
                            : {}
                        }
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 min-h-0">
                    <WaveformCanvas
                      data={currentWaveformData}
                      color={currentColor}
                      label={getCurrentWaveformLabel()}
                      yAxisLabel="Acceleration (g)"
                    />
                  </div>
                </div>

                <div className="flex-1 min-h-[220px] flex flex-col">
                  <div className="flex items-center gap-1 mb-1.5">
                    <button
                      onClick={() => setActiveSpectrumTab('envelope')}
                      className={`px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-wide transition-all ${
                        activeSpectrumTab === 'envelope'
                          ? 'text-white'
                          : 'text-[#4A6A8A] hover:text-[#8AAFCF]'
                      }`}
                      style={
                        activeSpectrumTab === 'envelope'
                          ? { backgroundColor: '#00E5A030', color: '#00E5A0' }
                          : {}
                      }
                    >
                      包络谱
                    </button>
                    {analysisResult.isMultiChannel && (
                      <button
                        onClick={() => setActiveSpectrumTab('orbit')}
                        className={`px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-wide transition-all ${
                          activeSpectrumTab === 'orbit'
                            ? 'text-white'
                            : 'text-[#4A6A8A] hover:text-[#8AAFCF]'
                        }`}
                        style={
                          activeSpectrumTab === 'orbit'
                            ? { backgroundColor: '#FF9F4330', color: '#FF9F43' }
                            : {}
                        }
                      >
                        轴心轨迹
                      </button>
                    )}
                    {analysisResult.isMultiChannel && analysisResult.horizontalWaveform && (
                      <>
                        <button
                          onClick={() => setActiveWaveformTab('original')}
                          className={`px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-wide transition-all ml-auto ${
                            activeWaveformTab === 'original'
                              ? 'text-white'
                              : 'text-[#4A6A8A] hover:text-[#8AAFCF]'
                          }`}
                          style={
                            activeWaveformTab === 'original'
                              ? { backgroundColor: '#00E5A030', color: '#00E5A0' }
                              : {}
                          }
                        >
                          水平
                        </button>
                        <button
                          onClick={() => setActiveWaveformTab('filtered')}
                          className={`px-3 py-1 rounded text-[10px] font-semibold uppercase tracking-wide transition-all ${
                            activeWaveformTab === 'filtered'
                              ? 'text-white'
                              : 'text-[#4A6A8A] hover:text-[#8AAFCF]'
                          }`}
                          style={
                            activeWaveformTab === 'filtered'
                              ? { backgroundColor: '#4DA6FF30', color: '#4DA6FF' }
                              : {}
                          }
                        >
                          垂直
                        </button>
                      </>
                    )}
                  </div>
                  <div className="flex-1 min-h-0">
                    {activeSpectrumTab === 'envelope' ? (
                      <EnvelopeSpectrumCanvas
                        data={analysisResult.envelopeSpectrum}
                        charFreqs={analysisResult.characteristicFreqs}
                        matchedPeaks={analysisResult.matchedPeaks}
                      />
                    ) : (
                      <OrbitCanvas rotorAnalysis={analysisResult.rotorAnalysis ?? null} />
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0">
                <ResultPanel />
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-[#4A6A8A] text-sm">配置参数后点击"执行分析"</p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
