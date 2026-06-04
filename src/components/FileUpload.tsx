import { useCallback, useRef, useState } from 'react'
import { Upload, FileText, X } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { uploadCsv } from '@/api/client'

export default function FileUpload() {
  const {
    uploadResult,
    setUploadResult,
    isUploading,
    setIsUploading,
    setTimeCol,
    setAccelCol,
    setError,
    setAnalysisResult,
  } = useStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith('.csv')) {
        setError('仅支持CSV文件格式')
        return
      }
      setIsUploading(true)
      setError(null)
      setAnalysisResult(null)
      try {
        const result = await uploadCsv(file)
        setUploadResult(result)
        setTimeCol(result.suggestedTimeCol)
        setAccelCol(result.suggestedAccelCol)
      } catch (err) {
        setError(err instanceof Error ? err.message : '上传失败')
        setUploadResult(null)
      } finally {
        setIsUploading(false)
      }
    },
    [setUploadResult, setIsUploading, setTimeCol, setAccelCol, setError, setAnalysisResult]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const clearFile = useCallback(() => {
    setUploadResult(null)
    setAnalysisResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [setUploadResult, setAnalysisResult])

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-[#8AAFCF] uppercase tracking-wider">
        <Upload size={14} />
        <span>数据上传</span>
      </div>

      {!uploadResult ? (
        <div
          className={`relative border-2 border-dashed rounded-lg p-4 text-center transition-all duration-300 cursor-pointer ${
            dragOver
              ? 'border-[#00E5A0] bg-[#00E5A0]/10 shadow-[0_0_20px_rgba(0,229,160,0.15)]'
              : 'border-[#1B3A5C] hover:border-[#00E5A0]/50 hover:bg-[#0D1B2A]/50'
          } ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleInputChange}
          />
          <div className="space-y-2">
            <Upload
              size={28}
              className={`mx-auto transition-colors ${
                dragOver ? 'text-[#00E5A0]' : 'text-[#4A6A8A]'
              }`}
            />
            <p className="text-xs text-[#6B8AAB]">
              {isUploading ? '正在上传...' : '拖拽或点击上传CSV文件'}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-[#0D1B2A]/80 rounded-lg p-3 border border-[#1B3A5C] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <FileText size={16} className="text-[#00E5A0] shrink-0" />
              <span className="text-xs text-[#C8D8E8] truncate">
                {uploadResult.filename}
              </span>
            </div>
            <button
              onClick={clearFile}
              className="text-[#6B8AAB] hover:text-[#FF4D6A] transition-colors shrink-0"
            >
              <X size={14} />
            </button>
          </div>
          <div className="text-[10px] text-[#4A6A8A] space-y-0.5">
            <p>行数: {uploadResult.rowCount.toLocaleString()}</p>
            <p>列: {uploadResult.columns.join(', ')}</p>
          </div>
        </div>
      )}
    </div>
  )
}
