import { useState } from 'react';
import { Upload, Trash2, Download, AlertCircle } from 'lucide-react';

export interface Attachment {
  id: number;
  original_filename: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

interface EmailTemplateAttachmentsProps {
  attachments: Attachment[];
  onFilesSelected: (files: File[]) => void;
  onAttachmentRemove?: (attachmentId: number) => void;
  onDownload?: (attachmentId: number) => void;
  disabled?: boolean;
  templateId?: string | number;
}

const MAX_FILE_SIZE = 100 * 1024; // 100KB
const MAX_FILES = 5;

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

export default function EmailTemplateAttachments({
  attachments,
  onFilesSelected,
  onAttachmentRemove,
  onDownload,
  disabled = false,
  templateId
}: EmailTemplateAttachmentsProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setDragActive(e.type === 'dragenter' || e.type === 'dragover');
    }
  };

  const validateFiles = (files: FileList | File[]): File[] => {
    setError('');
    const fileArray = Array.from(files);

    if (attachments.length + fileArray.length > MAX_FILES) {
      setError(`Maximum ${MAX_FILES} attachments allowed`);
      return [];
    }

    const validFiles: File[] = [];
    for (const file of fileArray) {
      if (file.size > MAX_FILE_SIZE) {
        setError(`File "${file.name}" exceeds 100KB limit`);
        continue;
      }
      validFiles.push(file);
    }

    return validFiles;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (!disabled) {
      const files = validateFiles(e.dataTransfer.files);
      if (files.length > 0) {
        onFilesSelected(files);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = validateFiles(e.target.files);
      if (files.length > 0) {
        onFilesSelected(files);
      }
    }
  };

  const handleRemove = (attachmentId: number) => {
    if (onAttachmentRemove) {
      onAttachmentRemove(attachmentId);
    }
  };

  const handleDownload = (attachmentId: number) => {
    if (onDownload) {
      onDownload(attachmentId);
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? 'border-indigo-400 bg-indigo-500/5'
            : 'border-slate-700 bg-slate-900/30 hover:border-slate-600'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <input
          type="file"
          name="attachments"
          multiple
          accept="*/*"
          onChange={handleChange}
          disabled={disabled}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
        <div className="flex flex-col items-center gap-3">
          <Upload className={`h-6 w-6 ${dragActive ? 'text-indigo-400' : 'text-slate-500'}`} />
          <div>
            <p className="text-sm font-semibold text-slate-300">
              Drag & drop files or click to browse
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Max {formatFileSize(MAX_FILE_SIZE)} per file, up to {MAX_FILES} files total
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Attachments List */}
      {attachments.length > 0 && (
        <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
          <h4 className="text-xs font-semibold text-slate-300 mb-3">
            Attached Files ({attachments.length}/{MAX_FILES})
          </h4>
          <div className="space-y-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between p-3 rounded bg-slate-800/50 border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-200 truncate">
                    {attachment.original_filename}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {formatFileSize(attachment.file_size)} • {new Date(attachment.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  {templateId && (
                    <button
                      type="button"
                      onClick={() => handleDownload(attachment.id)}
                      className="p-1.5 rounded hover:bg-slate-700 transition-colors text-slate-400 hover:text-slate-200"
                      title="Download file"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemove(attachment.id)}
                    className="p-1.5 rounded hover:bg-red-500/20 transition-colors text-slate-400 hover:text-red-400"
                    title="Remove file"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info Message */}
      {attachments.length < MAX_FILES && (
        <div className="rounded-lg bg-indigo-600/5 border border-indigo-500/10 p-3">
          <p className="text-[10px] text-slate-400">
            Attachments can be used in email templates and will be included when campaigns are sent.
          </p>
        </div>
      )}
    </div>
  );
}
