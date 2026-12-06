const { extname } = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const cloudinary = require('../config/cloudinary');

const authenticated = 'authenticated';
const extensions = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx']);

function cleanFileName(value = 'document', decode = true) {
  let name = value;
  if (decode) {
    try {
      name = decodeURIComponent(name);
    } catch {
      // A literal percent sign is also valid in a filename.
    }
  }
  return name.replace(/[\x00-\x1f\x7f/\\]/g, '_').trim() || 'document';
}

function documentMetadata(record, urlField) {
  const { [urlField]: url, publicId, deliveryType, fileName, ...metadata } = record.toObject();
  const hasFile = Boolean(url || publicId);
  return {
    ...metadata,
    hasFile,
    ...(hasFile && { fileName: cleanFileName(fileName, deliveryType !== authenticated) }),
  };
}

function storedFileUrl(record, legacyUrl) {
  if (record.deliveryType === authenticated && record.publicId) {
    return cloudinary.url(record.publicId, {
      secure: true,
      resource_type: 'raw',
      type: authenticated,
      sign_url: true,
    });
  }

  if (!URL.canParse(legacyUrl || '')) return null;
  const url = new URL(legacyUrl);
  const prefix = `/${cloudinary.config().cloud_name}/raw/upload/`;
  if (url.origin === 'https://res.cloudinary.com' && url.pathname.startsWith(prefix)) {
    return url.href;
  }
  return null;
}

async function sendDocument(req, res, record, legacyUrl) {
  const url = storedFileUrl(record, legacyUrl);
  res.set('Cache-Control', 'private, no-store');
  if (!url) return res.status(404).json({ message: 'File not found' });

  const abort = new AbortController();
  const cancelTransfer = () => abort.abort();
  res.once('close', cancelTransfer);
  try {
    const upstream = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30000)]),
    });
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel();
      const status = upstream.status === 404 ? 404 : 502;
      return res.status(status).json({ message: status === 404 ? 'File not found' : 'Could not retrieve the file' });
    }

    const name = cleanFileName(record.fileName, record.deliveryType !== authenticated);
    const extension = extname(name).toLowerCase();
    res.attachment(name);
    res.type(extensions.has(extension) ? extension : 'application/octet-stream');
    res.set('X-Content-Type-Options', 'nosniff');
    if (extension === '.pdf' && req.query.download !== '1') {
      res.set('Content-Disposition', res.get('Content-Disposition').replace(/^attachment/, 'inline'));
    }
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch {
    if (!res.destroyed && !res.headersSent) {
      res.removeHeader('Content-Disposition');
      res.status(502).json({ message: 'Could not retrieve the file' });
    }
  } finally {
    res.off('close', cancelTransfer);
  }
}

function deleteDocument({ publicId, deliveryType }) {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: 'raw',
    type: deliveryType || 'upload',
  });
}

module.exports = { authenticated, cleanFileName, documentMetadata, sendDocument, deleteDocument };
