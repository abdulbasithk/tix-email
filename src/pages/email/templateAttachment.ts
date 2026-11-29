export type AttachmentChange =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'replace'; file: File };

type TemplateFields = {
  name?: string;
  subject?: string;
  htmlContent?: string;
  description?: string;
};

export function validateAttachment(file: File): string | null {
  return file.size > 102400 ? 'Attachment must not exceed 100 KiB.' : null;
}

export function buildTemplatePayload(data: TemplateFields, change: AttachmentChange): TemplateFields | FormData {
  if (change.kind === 'keep') return data;

  const formData = new FormData();
  formData.append('name', data.name ?? '');
  formData.append('subject', data.subject ?? '');
  formData.append('htmlContent', data.htmlContent ?? '');
  if (data.description !== undefined) formData.append('description', data.description);
  if (change.kind === 'replace') formData.append('attachment', change.file);
  else formData.append('removeAttachment', 'true');
  return formData;
}
