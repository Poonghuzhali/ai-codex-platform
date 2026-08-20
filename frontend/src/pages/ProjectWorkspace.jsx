import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  getProject,
  getProjectFiles,
  createFile,
  updateFile,
  deleteFile,
  downloadProject,
  uploadFile,
  getVersions,
  saveVersion,
  getVersionDiff,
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
import {
  getComments,
  addComment,
  deleteComment,
  getReviews,
  createReview,
  approveReview,
  requestChanges,
  getMembers,
  shareProject,
} from '../api/collaboration'
import { useAuth } from '../context/AuthContext'
import { FiChevronDown } from 'react-icons/fi'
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
  FiUpload,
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
  const { user } = useAuth()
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
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [showNewFile, setShowNewFile] = useState(false)
  const [newFileName, setNewFileName] = useState('')
  const [renamingFile, setRenamingFile] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [showVersions, setShowVersions] = useState(false)
  const [versions, setVersions] = useState([])
  const [versionName, setVersionName] = useState('')
  const [selectedVersions, setSelectedVersions] = useState([])
  const [diffResult, setDiffResult] = useState(null)
  const [diffLoading, setDiffLoading] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [shareEmail, setShareEmail] = useState('')
  const [shareRole, setShareRole] = useState('viewer')
  const [shareLoading, setShareLoading] = useState(false)
  const [members, setMembers] = useState([])
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [commentLoading, setCommentLoading] = useState(false)
  const [showReviews, setShowReviews] = useState(false)
  const [reviews, setReviews] = useState([])
  const [newReview, setNewReview] = useState({ content: '', status: 'pending' })
  const [reviewLoading, setReviewLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('ai')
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

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadFile(projectId, file)
      const uploaded = res.data.file || res.data
      const exists = files.find((f) => (f._id || f.id) === (uploaded._id || uploaded.id))
      if (exists) {
        setFiles(files.map((f) => (f._id || f.id) === (uploaded._id || uploaded.id) ? uploaded : f))
      } else {
        setFiles([...files, uploaded])
      }
      selectFile(uploaded)
      toast.success(`${file.name} uploaded!`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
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

  const toggleVersionSelect = (versionId) => {
    setSelectedVersions((prev) => {
      if (prev.includes(versionId)) return prev.filter((id) => id !== versionId)
      if (prev.length >= 2) return [prev[1], versionId]
      return [...prev, versionId]
    })
    setDiffResult(null)
  }

  const handleDiff = async () => {
    if (selectedVersions.length !== 2) return
    setDiffLoading(true)
    try {
      const res = await getVersionDiff(projectId, selectedVersions[0], selectedVersions[1])
      setDiffResult(res.data)
    } catch {
      toast.error('Failed to load diff')
    } finally {
      setDiffLoading(false)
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

  const handleShare = async (e) => {
    e.preventDefault()
    if (!shareEmail.trim()) return
    setShareLoading(true)
    try {
      await shareProject(projectId, { email: shareEmail, role: shareRole })
      toast.success(`Shared with ${shareEmail}`)
      setShareEmail('')
      loadMembers()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to share')
    } finally {
      setShareLoading(false)
    }
  }

  const loadMembers = async () => {
    try {
      const res = await getMembers(projectId)
      setMembers(res.data.members || [])
    } catch {
      setMembers([])
    }
  }

  const loadComments = async () => {
    try {
      const res = await getComments(projectId)
      setComments(res.data.results || res.data.comments || res.data || [])
    } catch {
      setComments([])
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setCommentLoading(true)
    try {
      const res = await addComment(projectId, { content: newComment })
      setComments([res.data.comment || res.data, ...comments])
      setNewComment('')
      toast.success('Comment added')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add comment')
    } finally {
      setCommentLoading(false)
    }
  }

  const handleDeleteComment = async (commentId) => {
    if (!confirm('Delete this comment?')) return
    try {
      await deleteComment(commentId)
      setComments(comments.filter((c) => (c._id || c.id) !== commentId))
      toast.success('Comment deleted')
    } catch {
      toast.error('Failed to delete comment')
    }
  }

  const loadReviews = async () => {
    try {
      const res = await getReviews(projectId)
      setReviews(res.data.results || res.data.reviews || res.data || [])
    } catch {
      setReviews([])
    }
  }

  const handleCreateReview = async (e) => {
    e.preventDefault()
    if (!newReview.content.trim()) return
    setReviewLoading(true)
    try {
      const res = await createReview(projectId, { content: newReview.content, status: newReview.status })
      setReviews([res.data.review || res.data, ...reviews])
      setNewReview({ content: '', status: 'pending' })
      toast.success('Review created')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create review')
    } finally {
      setReviewLoading(false)
    }
  }

  const handleApproveReview = async (reviewId) => {
    try {
      const res = await approveReview(reviewId)
      setReviews(reviews.map((r) => (r._id || r.id) === reviewId ? (res.data.review || res.data) : r))
      toast.success('Review approved')
    } catch {
      toast.error('Failed to approve review')
    }
  }

  const handleRequestChanges = async (reviewId) => {
    try {
      const res = await requestChanges(reviewId, { content: 'Changes requested' })
      setReviews(reviews.map((r) => (r._id || r.id) === reviewId ? (res.data.review || res.data) : r))
      toast.success('Changes requested')
    } catch {
      toast.error('Failed to request changes')
    }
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
          <button className="pw__action-btn" onClick={() => { setShowShare(true); loadMembers() }} title="Share">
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
            <div className="pw__sidebar-actions">
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleUpload}
                accept=".py,.js,.ts,.jsx,.tsx,.java,.c,.cpp,.go,.rs,.sql,.html,.css,.scss,.json,.xml,.md,.sh,.rb,.php,.swift,.kt"
              />
              <button
                className="pw__sidebar-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Upload File"
              >
                {uploading ? <div className="spinner spinner--sm" /> : <FiUpload size={16} />}
              </button>
              <button className="pw__sidebar-btn" onClick={() => setShowNewFile(true)} title="New File">
                <FiPlus size={16} />
              </button>
            </div>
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
          <div className="collab-panel">
            <div className="collab-panel__tabs">
              <button className={`collab-panel__tab ${activeTab === 'ai' ? 'collab-panel__tab--active' : ''}`} onClick={() => setActiveTab('ai')}>
                <FiCpu size={14} /> AI
              </button>
              <button className={`collab-panel__tab ${activeTab === 'comments' ? 'collab-panel__tab--active' : ''}`} onClick={() => { setActiveTab('comments'); loadComments() }}>
                <FiMessageSquare size={14} /> Comments
              </button>
              <button className={`collab-panel__tab ${activeTab === 'reviews' ? 'collab-panel__tab--active' : ''}`} onClick={() => { setActiveTab('reviews'); loadReviews() }}>
                <FiCode size={14} /> Reviews
              </button>
            </div>

            {activeTab === 'ai' && (
              <div className="ai-panel">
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

            {activeTab === 'comments' && (
              <div className="collab-comments">
                <form className="collab-comments__form" onSubmit={handleAddComment}>
                  <textarea
                    className="form-textarea form-textarea--sm"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={2}
                  />
                  <button type="submit" className="btn btn--primary btn--sm" disabled={commentLoading || !newComment.trim()}>
                    {commentLoading ? <span className="btn__spinner btn__spinner--sm" /> : 'Post'}
                  </button>
                </form>
                <div className="collab-comments__list">
                  {comments.length === 0 ? (
                    <div className="empty-state empty-state--sm">
                      <FiMessageSquare size={24} />
                      <p>No comments yet</p>
                    </div>
                  ) : (
                    comments.map((c) => (
                      <div key={c._id || c.id} className="collab-comment">
                        <div className="collab-comment__avatar">
                          {(c.user?.username || c.user?.email || 'U')[0].toUpperCase()}
                        </div>
                        <div className="collab-comment__body">
                          <div className="collab-comment__header">
                            <span className="collab-comment__author">{c.user?.username || c.user?.email || 'User'}</span>
                            <span className="collab-comment__time">
                              {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
                            </span>
                            {(c.user?.id || c.user?._id || c.user) === (user?.id || user?._id || user) && (
                              <button className="collab-comment__delete" onClick={() => handleDeleteComment(c._id || c.id)}>
                                <FiTrash2 size={12} />
                              </button>
                            )}
                          </div>
                          <p className="collab-comment__text">{c.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="collab-reviews">
                <form className="collab-reviews__form" onSubmit={handleCreateReview}>
                  <textarea
                    className="form-textarea form-textarea--sm"
                    placeholder="Write a review..."
                    value={newReview.content}
                    onChange={(e) => setNewReview({ ...newReview, content: e.target.value })}
                    rows={2}
                  />
                  <div className="collab-reviews__form-actions">
                    <select className="form-select form-select--sm" value={newReview.status} onChange={(e) => setNewReview({ ...newReview, status: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="approved">Approve</option>
                      <option value="changes_requested">Request Changes</option>
                    </select>
                    <button type="submit" className="btn btn--primary btn--sm" disabled={reviewLoading || !newReview.content.trim()}>
                      {reviewLoading ? <span className="btn__spinner btn__spinner--sm" /> : 'Submit'}
                    </button>
                  </div>
                </form>
                <div className="collab-reviews__list">
                  {reviews.length === 0 ? (
                    <div className="empty-state empty-state--sm">
                      <FiCode size={24} />
                      <p>No reviews yet</p>
                    </div>
                  ) : (
                    reviews.map((r) => (
                      <div key={r._id || r.id} className={`collab-review collab-review--${r.status}`}>
                        <div className="collab-review__header">
                          <span className="collab-review__author">{r.reviewer?.username || r.reviewer?.email || 'User'}</span>
                          <span className={`collab-review__status collab-review__status--${r.status}`}>{r.status?.replace('_', ' ')}</span>
                        </div>
                        <p className="collab-review__content">{r.content}</p>
                        <div className="collab-review__time">
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}
                        </div>
                        {(project?.user?.id === user?.id || r.reviewer?.id === user?.id) && r.status === 'pending' && (
                          <div className="collab-review__actions">
                            <button className="btn btn--primary btn--xs" onClick={() => handleApproveReview(r._id || r.id)}>
                              <FiCheckCircle size={12} /> Approve
                            </button>
                            <button className="btn btn--ghost btn--xs" onClick={() => handleRequestChanges(r._id || r.id)}>
                              <FiAlertTriangle size={12} /> Request Changes
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showVersions && (
        <div className="modal-overlay" onClick={() => { setShowVersions(false); setSelectedVersions([]); setDiffResult(null) }}>
          <div className="modal modal--lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2><FiClock size={20} /> Version History</h2>
              <button className="modal__close" onClick={() => { setShowVersions(false); setSelectedVersions([]); setDiffResult(null) }}>&times;</button>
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

              {versions.length >= 2 && (
                <div className="version-diff-bar">
                  <span className="version-diff-hint">
                    {selectedVersions.length === 0 && 'Select 2 versions to compare'}
                    {selectedVersions.length === 1 && '1 selected — pick 1 more'}
                    {selectedVersions.length === 2 && '2 selected — ready to compare'}
                  </span>
                  <button
                    className="btn btn--secondary btn--sm"
                    disabled={selectedVersions.length !== 2 || diffLoading}
                    onClick={handleDiff}
                  >
                    {diffLoading ? <><span className="btn__spinner btn__spinner--sm" /> Comparing...</> : <><FiGitBranch size={14} /> Compare</>}
                  </button>
                  {selectedVersions.length > 0 && (
                    <button className="btn btn--ghost btn--sm" onClick={() => { setSelectedVersions([]); setDiffResult(null) }}>
                      Clear
                    </button>
                  )}
                </div>
              )}

              <div className="version-list">
                {versions.length === 0 ? (
                  <div className="empty-state empty-state--sm">
                    <FiClock size={32} />
                    <p>No versions saved yet</p>
                  </div>
                ) : (
                  versions.map((v, i) => {
                    const vid = v._id || v.id || i
                    const isSelected = selectedVersions.includes(vid)
                    return (
                      <div
                        key={vid}
                        className={`version-item ${isSelected ? 'version-item--selected' : ''}`}
                        onClick={() => toggleVersionSelect(vid)}
                      >
                        <input
                          type="checkbox"
                          className="version-item__checkbox"
                          checked={isSelected}
                          onChange={() => toggleVersionSelect(vid)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <FiGitBranch size={16} />
                        <div className="version-item__info">
                          <span className="version-item__name">{v.name || v.message || `Version ${i + 1}`}</span>
                          <span className="version-item__date">
                            {v.createdAt ? new Date(v.createdAt).toLocaleString() : ''}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {diffResult && (
                <div className="version-diff">
                  <div className="version-diff__header">
                    <FiGitBranch size={16} />
                    <span>Diff: {diffResult.version1?.name || 'v1'} → {diffResult.version2?.name || 'v2'}</span>
                    <span className="version-diff__stats">
                      <span className="version-diff__added">+{diffResult.added_count} added</span>
                      <span className="version-diff__removed">-{diffResult.removed_count} removed</span>
                    </span>
                  </div>
                  <div className="version-diff__content">
                    {diffResult.added.length === 0 && diffResult.removed.length === 0 && (
                      <p className="version-diff__empty">No differences found</p>
                    )}
                    {diffResult.removed.map((line, i) => (
                      <div key={`r-${i}`} className="version-diff__line version-diff__line--removed">
                        <span className="version-diff__prefix">-</span>
                        <span>{line}</span>
                      </div>
                    ))}
                    {diffResult.added.map((line, i) => (
                      <div key={`a-${i}`} className="version-diff__line version-diff__line--added">
                        <span className="version-diff__prefix">+</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showShare && (
        <div className="modal-overlay" onClick={() => setShowShare(false)}>
          <div className="modal modal--lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2><FiShare2 size={20} /> Share Project</h2>
              <button className="modal__close" onClick={() => setShowShare(false)}>&times;</button>
            </div>
            <div className="modal__body">
              <form className="share-form" onSubmit={handleShare}>
                <div className="share-form__row">
                  <input
                    type="email"
                    className="form-input"
                    placeholder="Enter email address"
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    required
                  />
                  <select className="form-select" value={shareRole} onChange={(e) => setShareRole(e.target.value)}>
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button type="submit" className="btn btn--primary" disabled={shareLoading}>
                    {shareLoading ? <span className="btn__spinner btn__spinner--sm" /> : 'Share'}
                  </button>
                </div>
              </form>

              <div className="share-link">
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

              <div className="share-members">
                <label className="form-label">Members ({members.length})</label>
                {members.length === 0 ? (
                  <p className="form-hint">No members yet. Share with someone to get started.</p>
                ) : (
                  <div className="share-members__list">
                    {members.map((m) => (
                      <div key={m.id || m.user_id} className="share-members__item">
                        <div className="share-members__avatar">
                          {(m.username || m.email || '?')[0].toUpperCase()}
                        </div>
                        <div className="share-members__info">
                          <span className="share-members__name">{m.username || m.email}</span>
                          <span className="share-members__email">{m.email}</span>
                        </div>
                        <span className={`share-members__badge share-members__badge--${m.role}`}>{m.role}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
