import { useEffect, useCallback, useState } from 'react'
import { Settings, Cpu, Filter, Play, RotateCcw, ChevronDown, ChevronUp, Waves, GitBranch } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { fetchBearingPresets, analyzeSignal } from '@/api/client'
import FileUpload from './FileUpload'
import type { WindowType } from '@/types'

export default function ParameterPanel() {
  const {
    uploadResult,
    bearingPresets,
    setBearingPresets,
    selectedPresetIndex,
    setSelectedPresetIndex,
    bearingParams,
    setBearingParams,
    filterParams,
    setFilterParams,
    window,
    setWindow,
    rpm,
    setRpm,
    timeCol,
    setTimeCol,
    accelCol,
    setAccelCol,
    horizontalCol,
    setHorizontalCol,
    verticalCol,
    setVerticalCol,
    isAnalyzing,
    setIsAnalyzing,
    setAnalysisResult,
    setError,
    reset,
  } = useStore()

  const [bearingOpen, setBearingOpen] = useState(true)
  const [filterOpen, setFilterOpen] = useState(true)
  const [channelOpen, setChannelOpen] = useState(true)

  const windowOptions: { value: WindowType; label: string; desc: string }[] = [
    { value: 'hann', label: 'Hanning 窗', desc: '最常用，旁瓣抑制好' },
    { value: 'hamming', label: 'Hamming 窗', desc: '主瓣稍窄，旁瓣略高' },
    { value: 'blackman', label: 'Blackman 窗', desc: '旁瓣抑制最好，主瓣宽' },
    { value: 'bartlett', label: 'Bartlett 窗', desc: '三角窗，过渡平滑' },
    { value: 'none', label: '无窗 / 矩形', desc: '不施加窗函数' },
  ]

  useEffect(() => {
    fetchBearingPresets()
      .then(setBearingPresets)
      .catch(() => {})
  }, [setBearingPresets])

  const handleAnalyze = useCallback(async () => {
    if (!uploadResult) return
    setIsAnalyzing(true)
    setError(null)
    try {
      const result = await analyzeSignal({
        filename: uploadResult.filename,
        timeCol,
        accelCol,
        horizontalCol: horizontalCol ?? undefined,
        verticalCol: verticalCol ?? undefined,
        rpm,
        bearingParams,
        filterParams,
        window,
      })
      setAnalysisResult(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析失败')
      setAnalysisResult(null)
    } finally {
      setIsAnalyzing(false)
    }
  }, [uploadResult, timeCol, accelCol, horizontalCol, verticalCol, rpm, bearingParams, filterParams, window, setIsAnalyzing, setAnalysisResult, setError])

  const inputClass =
    'w-full bg-[#0A1628] border border-[#1B3A5C] rounded px-2 py-1.5 text-xs text-[#C8D8E8] focus:border-[#00E5A0] focus:outline-none focus:shadow-[0_0_8px_rgba(0,229,160,0.2)] transition-all'
  const labelClass = 'text-[10px] text-[#6B8AAB] uppercase tracking-wide'

  return (
    <div className="space-y-4">
      <FileUpload />

      {uploadResult && (
        <>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
              <Settings size={14} />
              <span>数据列</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelClass}>时间列</label>
                <select
                  value={timeCol}
                  onChange={(e) => setTimeCol(Number(e.target.value))}
                  className={inputClass}
                >
                  {uploadResult.columns.map((col, i) => (
                    <option key={i} value={i}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>加速度列</label>
                <select
                  value={accelCol}
                  onChange={(e) => setAccelCol(Number(e.target.value))}
                  className={inputClass}
                >
                  {uploadResult.columns.map((col, i) => (
                    <option key={i} value={i}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => setChannelOpen(!channelOpen)}
              className="flex items-center justify-between w-full text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider hover:text-[#00E5A0] transition-colors"
            >
              <div className="flex items-center gap-2">
                <GitBranch size={14} />
                <span>双通道关联</span>
              </div>
              {channelOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {channelOpen && (
              <div className="bg-[#0D1B2A]/60 border border-[#1B3A5C] rounded-lg p-2.5 space-y-2">
                <p className="text-[9px] text-[#4A6A8A] leading-relaxed">
                  同时选择水平和垂直方向通道，进行轴心轨迹分析和不平衡/不对中故障诊断
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>水平方向</label>
                    <select
                      value={horizontalCol ?? -1}
                      onChange={(e) => setHorizontalCol(Number(e.target.value) >= 0 ? Number(e.target.value) : null)}
                      className={inputClass}
                    >
                      <option value={-1}>-- 未选择 --</option>
                      {uploadResult.columns.map((col, i) => (
                        <option key={i} value={i}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>垂直方向</label>
                    <select
                      value={verticalCol ?? -1}
                      onChange={(e) => setVerticalCol(Number(e.target.value) >= 0 ? Number(e.target.value) : null)}
                      className={inputClass}
                    >
                      <option value={-1}>-- 未选择 --</option>
                      {uploadResult.columns.map((col, i) => (
                        <option key={i} value={i}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {horizontalCol !== null && verticalCol !== null && (
                  <div className="flex items-center gap-1.5 text-[9px] text-[#00E5A0]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#00E5A0] animate-pulse" />
                    已启用多通道分析
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
              <Cpu size={14} />
              <span>转速 & 轴承</span>
            </div>
            <div>
              <label className={labelClass}>转速 (RPM)</label>
              <input
                type="number"
                value={rpm}
                onChange={(e) => setRpm(Number(e.target.value))}
                className={inputClass}
                min={1}
              />
            </div>
            <div>
              <label className={labelClass}>预设型号</label>
              <select
                value={selectedPresetIndex}
                onChange={(e) => setSelectedPresetIndex(Number(e.target.value))}
                className={inputClass}
              >
                <option value={-1}>自定义</option>
                {bearingPresets.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setBearingOpen(!bearingOpen)}
              className="flex items-center justify-between w-full text-[10px] text-[#4A6A8A] hover:text-[#8AAFCF] transition-colors"
            >
              <span>轴承几何参数</span>
              {bearingOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {bearingOpen && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>滚珠数</label>
                  <input
                    type="number"
                    value={bearingParams.ballCount}
                    onChange={(e) => setBearingParams({ ballCount: Number(e.target.value) })}
                    className={inputClass}
                    min={1}
                  />
                </div>
                <div>
                  <label className={labelClass}>滚珠直径mm</label>
                  <input
                    type="number"
                    step="0.01"
                    value={bearingParams.ballDiameter}
                    onChange={(e) => setBearingParams({ ballDiameter: Number(e.target.value) })}
                    className={inputClass}
                    min={0.1}
                  />
                </div>
                <div>
                  <label className={labelClass}>节径mm</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bearingParams.pitchDiameter}
                    onChange={(e) => setBearingParams({ pitchDiameter: Number(e.target.value) })}
                    className={inputClass}
                    min={0.1}
                  />
                </div>
                <div>
                  <label className={labelClass}>接触角°</label>
                  <input
                    type="number"
                    step="1"
                    value={bearingParams.contactAngle}
                    onChange={(e) => setBearingParams({ contactAngle: Number(e.target.value) })}
                    className={inputClass}
                    min={0}
                    max={90}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
              <Filter size={14} />
              <span>带通滤波</span>
            </div>
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center justify-between w-full text-[10px] text-[#4A6A8A] hover:text-[#8AAFCF] transition-colors"
            >
              <span>滤波参数</span>
              {filterOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            {filterOpen && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>下限Hz</label>
                  <input
                    type="number"
                    value={filterParams.lowFreq}
                    onChange={(e) => setFilterParams({ lowFreq: Number(e.target.value) })}
                    className={inputClass}
                    min={0}
                  />
                </div>
                <div>
                  <label className={labelClass}>上限Hz</label>
                  <input
                    type="number"
                    value={filterParams.highFreq}
                    onChange={(e) => setFilterParams({ highFreq: Number(e.target.value) })}
                    className={inputClass}
                    min={1}
                  />
                </div>
                <div className="col-span-2">
                  <label className={labelClass}>滤波器阶数</label>
                  <input
                    type="number"
                    value={filterParams.order}
                    onChange={(e) => setFilterParams({ order: Number(e.target.value) })}
                    className={inputClass}
                    min={1}
                    max={10}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
              <Waves size={14} />
              <span>FFT窗函数</span>
            </div>
            <div className="bg-[#0D1B2A]/60 border border-[#1B3A5C] rounded-lg p-2.5 space-y-2">
              <p className="text-[9px] text-[#4A6A8A] leading-relaxed">
                加窗抑制频谱泄漏，防止非整数倍采样率下旁瓣淹没故障特征频率
              </p>
              <div>
                <label className={labelClass}>窗函数类型</label>
                <select
                  value={window}
                  onChange={(e) => setWindow(e.target.value as WindowType)}
                  className={inputClass}
                >
                  {windowOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[9px] text-[#00E5A0]/70 font-mono">
                {windowOptions.find((o) => o.value === window)?.desc}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 ${
                isAnalyzing
                  ? 'bg-[#1B3A5C] text-[#4A6A8A] cursor-not-allowed'
                  : 'bg-[#00E5A0]/15 text-[#00E5A0] border border-[#00E5A0]/40 hover:bg-[#00E5A0]/25 hover:shadow-[0_0_20px_rgba(0,229,160,0.2)] hover:border-[#00E5A0]'
              }`}
            >
              <Play size={16} />
              {isAnalyzing ? '分析中...' : '执行分析'}
            </button>
            <button
              onClick={reset}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs text-[#6B8AAB] border border-[#1B3A5C] hover:border-[#4A6A8A] hover:text-[#8AAFCF] transition-all"
            >
              <RotateCcw size={12} />
              重置
            </button>
          </div>
        </>
      )}
    </div>
  )
}
