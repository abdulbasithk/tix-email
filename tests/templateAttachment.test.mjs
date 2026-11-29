import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTemplatePayload, validateAttachment } from '../src/pages/email/templateAttachment.ts';

const fields = { name: 'Welcome', subject: 'Hello', description: 'Internal', htmlContent: '<p>Hello</p>' };

test('accepts files through 100 KiB and rejects larger files', () => {
  assert.equal(validateAttachment(new File([new Uint8Array(102400)], 'limit.txt')), null);
  assert.match(validateAttachment(new File([new Uint8Array(102401)], 'large.txt')), /100 KiB/);
});

test('preserves existing JSON requests when attachments are unchanged', () => {
  assert.deepEqual(buildTemplatePayload(fields, { kind: 'keep' }), fields);
});

test('multipart payload replaces or removes an attachment without losing template fields', () => {
  const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
  const replacement = buildTemplatePayload(fields, { kind: 'replace', file });
  assert.ok(replacement instanceof FormData);
  for (const [key, value] of Object.entries(fields)) assert.equal(replacement.get(key), value);
  assert.equal(replacement.get('attachment'), file);
  assert.equal(replacement.has('removeAttachment'), false);

  const removal = buildTemplatePayload(fields, { kind: 'remove' });
  assert.equal(removal.get('removeAttachment'), 'true');
  assert.equal(removal.has('attachment'), false);
  assert.equal(removal.get('htmlContent'), fields.htmlContent);
});
