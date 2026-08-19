import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  getProject,
  getProjectFiles,
  createFile,
  updateFile,
  deleteFile,
  downloadProject,
  getVersions,
  saveVersion,
} from '../api/projects'
import {
  explainCode,
  findBugs,
  fixBugs,
  optimizeCode,
  generateCode,
  convertCode,
  generateComments,
  generateDocumentation,
  generateTestCases,
  generateSQLQuery,
  explainError,
  detectSecurityIssues,
  getCodeQualityScore,
  getComplexityAnalysis,
  aiCodeReview,
} from '../api/ai'
import {   FiChevronDown } from 'react-icons/fi'
import '../styles/editor.css'
import '../styles/ai-panel.css'
import {
  FiFile,
  FiFileText,
  FiPlus,
  FiSave,
  FiDownload,
  FiArrowLeft,
  FiChevronLeft,
  FiChevronRight,
  FiCpu,
  FiTrash2,
  FiEdit3,
  FiClock,
  FiCopy,
  FiPlay,
  FiSearch,
  FiLock,
  FiZap,
  FiAlertTriangle,
  FiCheckCircle,
  FiBarChart2,
  FiRefreshCw,
  FiShare2,
  FiFolder,
  FiMoreVertical,
  FiCode,
  FiShield,
  FiMessageSquare,
  FiBook,
  FiCheckSquare,
  FiDatabase,
  FiAlertCircle,
  FiActivity,
  FiGitBranch,
  FiX,
} from 'react-icons/fi'
import toast from 'react-hot-toast'

const LANGUAGES_MAP = {
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  java: 'java',
  cpp: 'cpp',
  c: 'c',
  go: 'go',
  rs: 'rust',
  html: 'html',
  css: 'css',
  scss: 'scss',
  json: 'json',
  xml: 'xml',
  md: 'markdown',
  sql: 'sql',
  sh: 'shell',
  rb: 'ruby',
  php: 'php',
  swift: 'swift',
  kt: 'kotlin',
}

function detectLanguage(filename) {
  if (!filename) return 'plaintext'
  const ext = filename.split('.').pop()?.toLowerCase()
  return LANGUAGES_MAP[ext] || 'plaintext'
}

const AI_FEATURES = [
  { id: 'explain', label: 'Explain Code', icon: FiMessageSquare, api: explainCode, color: '#58a6ff' },
  { id: 'find-bugs', label: 'Find Bugs', icon: FiAlertTriangle, api: findBugs, color: '#d29922' },
  { id: 'fix-bugs', label: 'Fix Bugs', icon: FiZap, api: fixBugs, color: '#3fb950' },
  { id: 'optimize', label: 'Optimize Code', icon: FiActivity, api: optimizeCode, color: '#58a6ff' },
  { id: 'comments', label: 'Generate Comments', icon: FiMessageSquare, api: generateComments, color: '#8b949e' },
  { id: 'docs', label: 'Generate Documentation', icon: FiBook, api: generateDocumentation, color: '#79c0ff' },
  { id: 'tests', label: 'Generate Tests', icon: FiCheckSquare, api: generateTestCases, color: '#3fb950' },
  { id: 'sql', label: 'Generate SQL Query', icon: FiDatabase, api: generateSQLQuery, color: '#d29922' },
  { id: 'error', label: 'Explain Error', icon: FiAlertCircle, api: explainError, color: '#f85149' },
  { id: 'security', label: 'Security Issues', icon: FiShield, api: detectSecurityIssues, color: '#f85149' },
  { id: 'quality', label: 'Code Quality Score', icon: FiBarChart2, api: getCodeQualityScore, color: '#3fb950' },
  { id: 'complexity', label: 'Complexity Analysis', icon: FiActivity, api: getComplexityAnalysis, color: '#bc8cff' },
  { id: 'review', label: 'AI Code Review', icon: FiCode, api: aiCodeReview, color: '#58a6ff' },
  { id: 'convert', label: 'Convert Code', icon: FiRefreshCw, api: convertCode, color: '#d29922' },
  { id: 'generate', label: 'Generate Code', icon: FiCpu, api: generateCode, color: '#bc8cff' },
]

export default function ProjectWorkspace() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [files, setFiles] = useState([])
  const [activeFile, setActiveFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [aiPanelOpen, setAiPanelOpen] = useState(true)
  const [expandedAI, setExpandedAI] = useState(null)
  const [aiResults, setAiResults] = useState({})
  const [aiLoading, setAiLoading] = useState(null)
  const [aiInput, setAiInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showNewFile, setShowNewFile] = useState(false)
  const [newFileName, setNewFileName] = useState('')
  const [renamingFile, setRenamingFile] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [showVersions, setShowVersions] = useState(false)
  const [versions, setVersions] = useState([])
  const [versionName, setVersionName] = useState('')
  const [showShare, setShowShare] = useState(false)
  const [convertTarget, setConvertTarget] = useState('python')
  const [generatePrompt, setGeneratePrompt] = useState('')

  useEffect(() => {
    fetchData()
  }, [projectId])

  const fetchData = async () => {
    try {
      const [projRes, filesRes] = await Promise.all([
        getProject(projectId),
        getProjectFiles(projectId),
      ])
      setProject(projRes.data.project || projRes.data)
      const fileList = filesRes.data.results || filesRes.data.files || filesRes.data || []
      setFiles(fileList)
      if (fileList.length > 0 && !activeFile) {
        selectFile(fileList[0])
      }
    } catch {
      toast.error('Failed to load project')
      navigate('/workspace')
    } finally {
      setLoading(false)
    }
  }

  const selectFile = async (file) => {
    setActiveFile(file)
    setFileContent(file.content || '')
  }

  const handleSave = async () => {
    if (!activeFile) return
    setSaving(true)
    try {
      await updateFile(projectId, activeFile._id || activeFile.id, {
        content: fileContent,
      })
      toast.success('File saved!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateFile = async (e) => {
    e.preventDefault()
    if (!newFileName.trim()) return
    try {
      const res = await createFile(projectId, {
        filename: newFileName,
        content: '',
        language: detectLanguage(newFileName),
      })
      const newFile = res.data.file || res.data
      setFiles([...files, newFile])
      setShowNewFile(false)
      setNewFileName('')
      selectFile(newFile)
      toast.success('File created!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create file')
    }
  }

  const handleDeleteFile = async (file) => {
    if (!confirm(`Delete ${file.filename}?`)) return
    try {
      await deleteFile(projectId, file._id || file.id)
      const updated = files.filter((f) => (f._id || f.id) !== (file._id || file.id))
      setFiles(updated)
      if (activeFile && (activeFile._id || activeFile.id) === (file._id || file.id)) {
        setActiveFile(null)
        setFileContent('')
        if (updated.length > 0) selectFile(updated[0])
      }
      toast.success('File deleted!')
    } catch {
      toast.error('Failed to delete file')
    }
  }

  const handleRenameFile = async (file) => {
    if (!renameValue.trim()) return
    try {
      await updateFile(projectId, file._id || file.id, { filename: renameValue })
      setFiles(files.map((f) => (f._id || f.id) === (file._id || file.id) ? { ...f, filename: renameValue } : f))
      if (activeFile && (activeFile._id || activeFile.id) === (file._id || file.id)) {
        setActiveFile({ ...activeFile, filename: renameValue })
      }
      setRenamingFile(null)
      toast.success('File renamed!')
    } catch {
      toast.error('Failed to rename file')
    }
  }

  const handleDownload = async () => {
    try {
      const res = await downloadProject(projectId)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `${project?.name || 'project'}.zip`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download project')
    }
  }

  const handleLoadVersions = async () => {
    setShowVersions(true)
    try {
      const res = await getVersions(projectId)
      setVersions(res.data.versions || res.data || [])
    } catch {
      toast.error('Failed to load versions')
    }
  }

  const handleSaveVersion = async () => {
    if (!versionName.trim()) {
      toast.error('Version name is required')
      return
    }
    try {
      await saveVersion(projectId, { name: versionName })
      setVersionName('')
      toast.success('Version saved!')
      handleLoadVersions()
    } catch {
      toast.error('Failed to save version')
    }
  }

  const handleAIFeature = async (feature) => {
    const code = fileContent
    if (!code.trim()) {
      toast.error('No code to analyze')
      return
    }
    setAiLoading(feature.id)
    try {
      const payload = {
        code,
        language: activeFile ? detectLanguage(activeFile.filename) : 'javascript',
        fromLanguage: activeFile ? detectLanguage(activeFile.filename) : 'javascript',
      }
      if (feature.id === 'convert') payload.toLanguage = convertTarget
      if (feature.id === 'generate') { payload.description = generatePrompt; payload.language = convertTarget || 'python' }
      if (feature.id === 'error') payload.errorMessage = aiInput

      const res = await feature.api(payload)
      setAiResults({ ...aiResults, [feature.id]: res.data.result || res.data.explanation || res.data.analysis || JSON.stringify(res.data) })
    } catch (err) {
      setAiResults({ ...aiResults, [feature.id]: `Error: ${err.response?.data?.message || 'AI request failed'}` })
    } finally {
      setAiLoading(null)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="project-workspace">
      <div className="pw__topbar">
        <button className="pw__back" onClick={() => navigate('/workspace')}>
          <FiArrowLeft size={20} />
        </button>
        <div className="pw__project-info">
          <FiFolder size={18} />
          <span className="pw__project-name">{project?.name || 'Project'}</span>
          {activeFile && (
            <>
              <FiChevronRight size={14} className="pw__separator" />
              <span className="pw__file-name">{activeFile.filename}</span>
            </>
          )}
        </div>
        <div className="pw__topbar-actions">
          <button className="pw__action-btn" onClick={handleSave} disabled={!activeFile || saving} title="Save">
            {saving ? <div className="spinner spinner--sm" /> : <FiSave size={18} />}
          </button>
          <button className="pw__action-btn" onClick={handleDownload} title="Download Project">
            <FiDownload size={18} />
          </button>
          <button className="pw__action-btn" onClick={handleLoadVersions} title="Version History">
            <FiClock size={18} />
          </button>
          <button className="pw__action-btn" onClick={() => setShowShare(true)} title="Share">
            <FiShare2 size={18} />
          </button>
          <button
            className={`pw__action-btn ${aiPanelOpen ? 'pw__action-btn--active' : ''}`}
            onClick={() => setAiPanelOpen(!aiPanelOpen)}
            title="AI Panel"
          >
            <FiCpu size={18} />
          </button>
        </div>
      </div>

      <div className="pw__body">
        <div className="pw__sidebar">
          <div className="pw__sidebar-header">
            <span>Files</span>
            <button className="pw__sidebar-btn" onClick={() => setShowNewFile(true)} title="New File">
              <FiPlus size={16} />
            </button>
          </div>
          {showNewFile && (
            <form className="pw__new-file" onSubmit={handleCreateFile}>
              <input
                type="text"
                className="pw__new-file-input"
                placeholder="filename.ext"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                autoFocus
                onBlur={() => { if (!newFileName) setShowNewFile(false) }}
              />
            </form>
          )}
          <div className="pw__file-tree">
            {files.map((file) => (
              <div
                key={file._id || file.id}
                className={`pw__file-item ${activeFile && (activeFile._id || activeFile.id) === (file._id || file.id) ? 'pw__file-item--active' : ''}`}
              >
                {renamingFile === (file._id || file.id) ? (
                  <form className="pw__rename-form" onSubmit={(e) => { e.preventDefault(); handleRenameFile(file) }}>
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="pw__rename-input"
                      autoFocus
                      onBlur={() => setRenamingFile(null)}
                    />
                  </form>
                ) : (
                  <div className="pw__file-click" onClick={() => selectFile(file)}>
                    <FiFile size={14} />
                    <span>{file.filename}</span>
                  </div>
                )}
                <div className="pw__file-actions">
                  <button
                    onClick={(e) => { e.stopPropagation(); setRenamingFile(file._id || file.id); setRenameValue(file.filename) }}
                    title="Rename"
                  >
                    <FiEdit3 size={12} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteFile(file) }}
                    title="Delete"
                  >
                    <FiTrash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
            {files.length === 0 && (
              <div className="pw__no-files">
                <FiFileText size={24} />
                <p>No files yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="pw__editor">
          {activeFile ? (
            <Editor
              height="100%"
              language={detectLanguage(activeFile.filename)}
              value={fileContent}
              onChange={(value) => setFileContent(value || '')}
              theme="vs-dark"
              options={{
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                minimap: { enabled: true },
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: 'on',
                lineNumbers: 'on',
                renderWhitespace: 'selection',
                bracketPairColorization: { enabled: true },
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                cursorSmoothCaretAnimation: 'on',
              }}
            />
          ) : (
            <div className="pw__no-editor">
              <FiCode size={48} />
              <h3>Select a file to edit</h3>
              <p>Choose a file from the sidebar or create a new one</p>
            </div>
          )}
        </div>

        {aiPanelOpen && (
          <div className="ai-panel">
            <div className="ai-panel__header">
              <FiCpu size={18} />
              <span>AI Features</span>
            </div>
            <div className="ai-panel__features">
              {AI_FEATURES.map((feature) => (
                <div key={feature.id} className="ai-feature">
                  <button
                    className={`ai-feature__toggle ${expandedAI === feature.id ? 'ai-feature__toggle--active' : ''}`}
                    onClick={() => setExpandedAI(expandedAI === feature.id ? null : feature.id)}
                  >
                    <div className="ai-feature__label">
                      <feature.icon size={16} style={{ color: feature.color }} />
                      <span>{feature.label}</span>
                    </div>
                    {expandedAI === feature.id ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
                  </button>
                  {expandedAI === feature.id && (
                    <div className="ai-feature__body">
                      {feature.id === 'convert' && (
                        <select
                          className="form-select form-select--sm"
                          value={convertTarget}
                          onChange={(e) => setConvertTarget(e.target.value)}
                        >
                          <option value="python">Python</option>
                          <option value="javascript">JavaScript</option>
                          <option value="java">Java</option>
                          <option value="typescript">TypeScript</option>
                          <option value="go">Go</option>
                          <option value="rust">Rust</option>
                          <option value="cpp">C++</option>
                        </select>
                      )}
                      {feature.id === 'generate' && (
                        <textarea
                          className="form-textarea form-textarea--sm"
                          placeholder="Describe what you want to generate..."
                          value={generatePrompt}
                          onChange={(e) => setGeneratePrompt(e.target.value)}
                          rows={2}
                        />
                      )}
                      {feature.id === 'error' && (
                        <input
                          type="text"
                          className="form-input form-input--sm"
                          placeholder="Paste the error message..."
                          value={aiInput}
                          onChange={(e) => setAiInput(e.target.value)}
                        />
                      )}
                      <button
                        className="btn btn--primary btn--sm btn--full"
                        onClick={() => handleAIFeature(feature)}
                        disabled={aiLoading === feature.id}
                      >
                        {aiLoading === feature.id ? (
                          <><span className="btn__spinner btn__spinner--sm" /> Analyzing...</>
                        ) : (
                          <><feature.icon size={14} /> Run</>
                        )}
                      </button>
                      {aiResults[feature.id] && (
                        <div className="ai-feature__result">
                          <div className="ai-feature__result-header">
                            <span>Result</span>
                            <button
                              className="btn btn--ghost btn--xs"
                              onClick={() => copyToClipboard(aiResults[feature.id])}
                            >
                              <FiCopy size={12} /> Copy
                            </button>
                          </div>
                          <pre className="ai-feature__result-content">{aiResults[feature.id]}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showVersions && (
        <div className="modal-overlay" onClick={() => setShowVersions(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2><FiClock size={20} /> Version History</h2>
              <button className="modal__close" onClick={() => setShowVersions(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="version-save">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Version name (e.g. v1.0)"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                />
                <button className="btn btn--primary" onClick={handleSaveVersion}>
                  <FiSave size={16} /> Save Version
                </button>
              </div>
              <div className="version-list">
                {versions.length === 0 ? (
                  <div className="empty-state empty-state--sm">
                    <FiClock size={32} />
                    <p>No versions saved yet</p>
                  </div>
                ) : (
                  versions.map((v, i) => (
                    <div key={v._id || v.id || i} className="version-item">
                      <FiGitBranch size={16} />
                      <div className="version-item__info">
                        <span className="version-item__name">{v.name}</span>
                        <span className="version-item__date">
                          {v.createdAt ? new Date(v.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showShare && (
        <div className="modal-overlay" onClick={() => setShowShare(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2><FiShare2 size={20} /> Share Project</h2>
              <button className="modal__close" onClick={() => setShowShare(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <div className="form-group">
                <label className="form-label">Share Link</label>
                <div className="form-input-row">
                  <input
                    type="text"
                    className="form-input"
                    value={`${window.location.origin}/workspace/${projectId}`}
                    readOnly
                  />
                  <button
                    className="btn btn--secondary"
                    onClick={() => copyToClipboard(`${window.location.origin}/workspace/${projectId}`)}
                  >
                    <FiCopy size={16} /> Copy
                  </button>
                </div>
              </div>
              <p className="form-hint">Anyone with this link can view the project if they have access.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
