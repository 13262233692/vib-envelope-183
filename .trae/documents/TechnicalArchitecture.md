## 1. 架构设计

```mermaid
flowchart TB
    subgraph 前端["前端 React + Vite"]
        A["文件上传组件"]
        B["参数配置面板"]
        C["Canvas波形渲染"]
        D["包络谱可视化"]
        E["频率标注模块"]
        F["报告生成模块"]
    end

    subgraph 后端["后端 Python Flask"]
        G["文件解析API"]
        H["信号处理引擎"]
        I["带通滤波器"]
        J["希尔伯特变换"]
        K["包络FFT计算"]
        L["特征频率计算"]
    end

    A -->|上传CSV| G
    B -->|参数配置| H
    G -->|原始数据| H
    H --> I --> J --> K --> L
    L -->|分析结果JSON| C
    L -->|分析结果JSON| D
    L -->|分析结果JSON| E
    L -->|分析结果JSON| F
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + TailwindCSS@3 + Vite
- **前端可视化**：原生Canvas API（高性能波形绘制）
- **前端PDF导出**：html2canvas + jsPDF
- **初始化工具**：vite-init
- **后端**：Python Flask + flask-cors
- **信号处理**：NumPy + SciPy（signal.hilbert, signal.butter, fft）
- **无数据库**：数据仅在分析过程中存在，不持久化存储

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 分析主页（单页应用） |

## 4. API定义

### 4.1 上传并解析CSV

```
POST /api/upload
Request: multipart/form-data { file: CSV文件 }
Response: {
  filename: string
  columns: string[]
  rowCount: number
  sampleData: number[][]  // 前100行
  suggestedTimeCol: number
  suggestedAccelCol: number
}
```

### 4.2 执行包络分析

```
POST /api/analyze
Request: {
  filename: string
  timeCol: number
  accelCol: number
  rpm: number
  bearingParams: {
    ballCount: number        // 滚珠数
    ballDiameter: number     // 滚珠直径 mm
    pitchDiameter: number    // 节径 mm
    contactAngle: number     // 接触角 度
  }
  filterParams: {
    lowFreq: number          // 带通下限 Hz
    highFreq: number         // 带通上限 Hz
    order: number            // 滤波器阶数
  }
}
Response: {
  originalWaveform: { time: number[], amplitude: number[] }
  filteredWaveform: { time: number[], amplitude: number[] }
  envelopeWaveform: { time: number[], amplitude: number[] }
  envelopeSpectrum: { frequency: number[], magnitude: number[] }
  characteristicFreqs: {
    bpfi: number, bpfo: number, bsf: number, ftf: number
  }
  matchedPeaks: {
    freq: number, magnitude: number, type: string, harmonic: number
  }[]
  sampleRate: number
  faultAssessment: {
    bpfiSeverity: string, bpfoSeverity: string, bsfSeverity: string, ftfSeverity: string
  }
}
```

### 4.3 获取预设轴承型号

```
GET /api/bearing-presets
Response: {
  name: string, ballCount: number, ballDiameter: number, pitchDiameter: number, contactAngle: number
}[]
```

## 5. 服务端架构图

```mermaid
flowchart LR
    A["Flask路由层"] --> B["信号处理服务层"]
    B --> C["文件解析模块"]
    B --> D["滤波模块"]
    B --> E["包络解调模块"]
    B --> F["FFT计算模块"]
    B --> G["特征频率计算模块"]
```

## 6. 数据模型

本工具无持久化数据库，所有数据在请求处理期间存在于内存中。上传的CSV文件临时存储于服务端 `/tmp` 目录，分析完成后自动清理。

### 6.1 核心数据结构

```typescript
interface AnalysisResult {
  originalWaveform: TimeSeriesData
  filteredWaveform: TimeSeriesData
  envelopeWaveform: TimeSeriesData
  envelopeSpectrum: FrequencyDomainData
  characteristicFreqs: CharacteristicFrequencies
  matchedPeaks: MatchedPeak[]
  sampleRate: number
  faultAssessment: FaultAssessment
}

interface TimeSeriesData {
  time: number[]
  amplitude: number[]
}

interface FrequencyDomainData {
  frequency: number[]
  magnitude: number[]
}

interface CharacteristicFrequencies {
  bpfi: number
  bpfo: number
  bsf: number
  ftf: number
}

interface MatchedPeak {
  freq: number
  magnitude: number
  type: 'bpfi' | 'bpfo' | 'bsf' | 'ftf'
  harmonic: number
}

interface FaultAssessment {
  bpfiSeverity: 'normal' | 'warning' | 'danger'
  bpfoSeverity: 'normal' | 'warning' | 'danger'
  bsfSeverity: 'normal' | 'warning' | 'danger'
  ftfSeverity: 'normal' | 'warning' | 'danger'
}
```
