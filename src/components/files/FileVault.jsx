import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  File,
  FileText,
  Image as ImageIcon,
  Trash2,
  Upload,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import {
  formatFileSize,
  formatShortDate,
  normaliseRole,
  sanitiseFileName,
} from '../../lib/workspaceHelpers'
import { ModalShell } from '../ui/WorkspaceUI'

const BUCKET_NAME = 'workspace-files'
const MAX_BYTES = 10485760 // 10 MB

function FileIcon({ mimeType, name }) {
  const lower = (name || '').toLowerCase()
  if (
    (mimeType || '').startsWith('image/') ||
    /\.(png|jpg|jpeg|webp|svg|gif)$/.test(lower)
  ) {
    return <ImageIcon className="h-4 w-4 text-[var(--td-red)]" />
  }
  if (
    (mimeType || '').includes('pdf') ||
    lower.endsWith('.pdf') ||
    lower.endsWith('.docx')
  ) {
    return <FileText className="h-4 w-4 text-[var(--td-ink)]" />
  }
  return <File className="h-4 w-4 text-[var(--td-mute)]" />
}

export default function FileVault({
  workspaceId,
  files,
  members,
  currentRole,
  currentUser,
  onFilesChange,
}) {
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)

  const [previewFile, setPreviewFile] = useState(null)
  const [previewSignedUrl, setPreviewSignedUrl] = useState('')
  const [vaultError, setVaultError] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const [busyFileId, setBusyFileId] = useState(null)

  const membersByUserId = useMemo(() => {
    const map = {}
    ;(members || []).forEach((m) => {
      map[m.user_id] = m
    })
    return map
  }, [members])

  const canDeleteFile = (file) => {
    const role = normaliseRole(currentRole)
    if (role === 'owner' || role === 'admin') return true
    return file.uploaded_by === currentUser.id
  }

  const showToast = (msg) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev))
    }, 3400)
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    setUploadError('')
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_BYTES) {
      setSelectedFile(null)
      setUploadError(
        `"${file.name}" (${formatFileSize(file.size)}) exceeds the 10 MB workspace limit.`,
      )
      return
    }
    setSelectedFile(file)
  }

  const handleUploadSubmit = async (event) => {
    event.preventDefault()
    setUploadError('')

    if (!selectedFile) {
      setUploadError('Please select a file under 10 MB.')
      return
    }
    if (selectedFile.size > MAX_BYTES) {
      setUploadError('File exceeds the 10 MB workspace limit.')
      return
    }
    if (!supabase) {
      setUploadError('Supabase client is not configured.')
      return
    }

    const storagePath = `${workspaceId}/${Date.now()}-${sanitiseFileName(selectedFile.name)}`
    const mimeType = selectedFile.type || 'application/octet-stream'

    setUploading(true)
    try {
      const { error: storageErr } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, selectedFile, {
          contentType: mimeType,
        })

      if (storageErr) {
        setUploadError(
          storageErr.message || 'Unable to upload file to storage vault.',
        )
        return
      }

      const { data: insertedRow, error: dbErr } = await supabase
        .from('files')
        .insert({
          workspace_id: workspaceId,
          uploaded_by: currentUser.id,
          file_name: selectedFile.name,
          file_size: selectedFile.size,
          mime_type: mimeType,
          storage_path: storagePath,
        })
        .select(
          'id, workspace_id, uploaded_by, file_name, file_size, mime_type, storage_path, created_at',
        )
        .single()

      if (dbErr) {
        await supabase.storage.from(BUCKET_NAME).remove([storagePath])
        setUploadError(dbErr.message || 'Unable to save file metadata.')
        return
      }

      if (insertedRow) {
        onFilesChange((prev) => [insertedRow, ...prev])
      }

      showToast(`Uploaded "${selectedFile.name}" to Cloud File Vault.`)
      setSelectedFile(null)
      setShowUploadModal(false)
    } catch {
      setUploadError('Unable to upload file right now. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handlePreview = async (file) => {
    if (!supabase) return
    setVaultError('')
    setBusyFileId(file.id)

    try {
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .createSignedUrl(file.storage_path, 60)

      if (error || !data?.signedUrl) {
        setVaultError(
          error?.message || 'Unable to generate signed preview link.',
        )
        return
      }

      const isInlinePreviewable =
        (file.mime_type || '').startsWith('image/') ||
        (file.mime_type || '').includes('pdf')

      if (isInlinePreviewable) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
      }

      setPreviewSignedUrl(data.signedUrl)
      setPreviewFile(file)
    } catch {
      setVaultError('Unable to generate signed preview link.')
    } finally {
      setBusyFileId(null)
    }
  }

  const handleDownload = async (file) => {
    if (!supabase) return
    setVaultError('')
    setBusyFileId(file.id)

    try {
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .createSignedUrl(file.storage_path, 60, {
          download: file.file_name,
        })

      if (error || !data?.signedUrl) {
        setVaultError(
          error?.message || 'Unable to generate signed download link.',
        )
        return
      }

      const link = document.createElement('a')
      link.href = data.signedUrl
      link.download = file.file_name
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showToast(`Downloading "${file.file_name}"...`)
    } catch {
      setVaultError('Unable to download file right now.')
    } finally {
      setBusyFileId(null)
    }
  }

  const handleDelete = async (file) => {
    if (!supabase) return
    setVaultError('')
    setBusyFileId(file.id)

    try {
      const { error: storageErr } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([file.storage_path])

      if (storageErr) {
        setVaultError(
          storageErr.message || 'Unable to remove file from storage bucket.',
        )
        return
      }

      const { error: dbErr } = await supabase
        .from('files')
        .delete()
        .eq('id', file.id)

      if (dbErr) {
        setVaultError(dbErr.message || 'Unable to delete file record.')
        return
      }

      onFilesChange((prev) => prev.filter((f) => f.id !== file.id))
      showToast(`Deleted "${file.file_name}".`)
    } catch {
      setVaultError('Unable to delete file right now.')
    } finally {
      setBusyFileId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Vault Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--td-card)] border border-[color:var(--td-line2)] px-5 py-4">
        <div>
          <p className="td-mono-label text-[var(--td-mute)]">
            Cloud File Sharing Vault
          </p>
          <p className="mt-1 text-sm text-[var(--td-ink)]">
            Private workspace storage ({files.length}{' '}
            {files.length === 1 ? 'file' : 'files'} · 10 MB max upload).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedFile(null)
            setUploadError('')
            setShowUploadModal(true)
          }}
          className="inline-flex items-stretch h-10 td-mono-label text-white group"
        >
          <span className="flex items-center gap-2 px-4 bg-[var(--td-red)] group-hover:bg-[var(--td-red-ink)] transition-colors">
            <Upload className="h-3.5 w-3.5" />
            Upload File
          </span>
          <span className="flex items-center justify-center w-10 bg-[var(--td-box)] text-[var(--td-box-ink)]">
            <File className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      {/* Vault Error Alert */}
      {vaultError && (
        <div
          role="alert"
          className="p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{vaultError}</span>
        </div>
      )}

      {/* Confirmation Toast */}
      {toastMessage && (
        <div className="px-4 py-3 bg-[var(--td-mint)] border border-[color:var(--td-line2)] text-xs text-[var(--td-mint-ink)] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Vault File Table */}
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] overflow-x-auto">
        {files.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-medium text-[var(--td-ink)]">
              No files uploaded to this workspace vault yet
            </p>
            <p className="mt-1 text-xs text-[var(--td-mute)]">
              Upload specifications, wireframes, or release documents up to 10
              MB.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[color:var(--td-line2)] bg-[var(--td-page)]/60">
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                  File Name
                </th>
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                  Size
                </th>
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium hidden sm:table-cell">
                  Uploaded By
                </th>
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium hidden md:table-cell">
                  Date
                </th>
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--td-line)] text-sm">
              {files.map((file) => {
                const allowDelete = canDeleteFile(file)
                const isBusy = busyFileId === file.id
                const uploaderName =
                  membersByUserId[file.uploaded_by]?.name ||
                  (file.uploaded_by === currentUser.id
                    ? currentUser.name
                    : 'Team Member')

                return (
                  <tr
                    key={file.id}
                    className="hover:bg-[var(--td-page)]/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 border border-[color:var(--td-line2)] bg-[var(--td-page)] flex items-center justify-center shrink-0">
                          <FileIcon
                            mimeType={file.mime_type}
                            name={file.file_name}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--td-ink)] truncate">
                            {file.file_name}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--td-soft)] truncate max-w-[220px]">
                            {file.mime_type}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-[var(--td-mute)] whitespace-nowrap">
                      {formatFileSize(file.file_size)}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[var(--td-ink)] hidden sm:table-cell whitespace-nowrap">
                      {uploaderName}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-[var(--td-mute)] hidden md:table-cell whitespace-nowrap">
                      {formatShortDate(file.created_at)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handlePreview(file)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-xs text-[var(--td-ink)] hover:border-[var(--td-ink)] disabled:opacity-40 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--td-mute)]" />
                          <span className="hidden sm:inline">Preview</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDownload(file)}
                          title="Download file"
                          aria-label={`Download ${file.file_name}`}
                          className="p-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-ink)] hover:border-[var(--td-red)] hover:text-[var(--td-red-ink)] disabled:opacity-40 transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>

                        {allowDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(file)}
                            title="Delete file"
                            aria-label={`Delete ${file.file_name}`}
                            className="p-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-mute)] hover:border-[var(--td-red)] hover:text-[var(--td-red-ink)] disabled:opacity-40 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Upload File Modal */}
      {showUploadModal && (
        <ModalShell
          eyebrow="Cloud File Vault"
          title="Upload a file to workspace"
          onClose={() => !uploading && setShowUploadModal(false)}
        >
          <form onSubmit={handleUploadSubmit} noValidate className="space-y-4">
            {uploadError && (
              <p
                role="alert"
                className="p-3 text-xs border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
              >
                {uploadError}
              </p>
            )}

            <div>
              <label
                htmlFor="vault-file-input"
                className="td-mono-label block text-[var(--td-mute)] mb-2"
              >
                Select Document or Asset (Max 10 MB)
              </label>
              <input
                id="vault-file-input"
                type="file"
                disabled={uploading}
                onChange={handleFileChange}
                className="block w-full text-xs text-[var(--td-mute)] border border-[color:var(--td-line2)] bg-[var(--td-page)]/50 p-2.5 file:mr-3 file:py-1.5 file:px-3 file:border-0 file:bg-[var(--td-box)] file:text-[var(--td-box-ink)] file:text-xs file:font-mono file:uppercase file:tracking-wider hover:file:bg-[var(--td-red)] file:transition-colors disabled:opacity-60"
              />
            </div>

            {selectedFile && (
              <div className="p-3.5 bg-[var(--td-page)] border border-[color:var(--td-line2)] text-xs space-y-1">
                <p className="font-semibold text-[var(--td-ink)] truncate">
                  {selectedFile.name}
                </p>
                <p className="font-mono text-[var(--td-mute)]">
                  {selectedFile.type || 'application/octet-stream'} ·{' '}
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={uploading}
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Upload to Vault'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Signed Preview & Download Modal */}
      {previewFile && (
        <ModalShell
          eyebrow="Private Signed Access (60s)"
          title={previewFile.file_name}
          onClose={() => {
            setPreviewFile(null)
            setPreviewSignedUrl('')
          }}
        >
          <div className="space-y-4">
            <div className="p-4 bg-[var(--td-page)] border border-[color:var(--td-line2)] space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <span className="td-mono-label text-[var(--td-mute)]">
                  MIME Type
                </span>
                <span className="font-mono text-[var(--td-ink)] text-right break-all">
                  {previewFile.mime_type}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="td-mono-label text-[var(--td-mute)]">
                  File Size
                </span>
                <span className="font-mono text-[var(--td-ink)]">
                  {formatFileSize(previewFile.file_size)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="td-mono-label text-[var(--td-mute)]">
                  Uploaded
                </span>
                <span className="font-mono text-[var(--td-ink)]">
                  {formatShortDate(previewFile.created_at)}
                </span>
              </div>
            </div>

            {(previewFile.mime_type || '').startsWith('image/') &&
              previewSignedUrl && (
                <div className="border border-[color:var(--td-line2)] bg-[var(--td-page)] p-2">
                  <img
                    src={previewSignedUrl}
                    alt={previewFile.file_name}
                    className="max-h-56 w-full object-contain mx-auto"
                  />
                </div>
              )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setPreviewFile(null)
                  setPreviewSignedUrl('')
                }}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)]"
              >
                Close
              </button>

              {previewSignedUrl && (
                <a
                  href={previewSignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-ink)] hover:border-[var(--td-ink)] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Tab
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  handleDownload(previewFile)
                  setPreviewFile(null)
                  setPreviewSignedUrl('')
                }}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
