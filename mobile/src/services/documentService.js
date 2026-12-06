import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { getCurrentUser } from './authService';
import api from './httpClient';
import { getSession } from './sessionStorage';
import { documentEndpoint, isObjectId } from '../features/documents/documentPaths';

const requestTimeout = 35000;

async function readDocument(document, { download = false, signal } = {}) {
  try {
    const response = await api.get(documentEndpoint(document), {
      responseType: 'arraybuffer',
      timeout: requestTimeout,
      signal,
      params: download ? { download: '1' } : undefined,
    });
    return new Uint8Array(response.data);
  } catch (err) {
    if (err.response?.data instanceof ArrayBuffer) {
      try {
        err.response.data = JSON.parse(new TextDecoder().decode(err.response.data));
      } catch {
        // Keep the original request error if the server did not return JSON.
      }
    }
    throw err;
  }
}

async function downloadsDirectory(session = null) {
  const account = session ?? await getSession();
  if (!account?.token) throw new Error('Sign in to access your downloads.');

  const userId = account.userId ?? (await getCurrentUser()).data._id;
  if (!isObjectId(userId)) throw new Error('Could not identify your account.');
  return new Directory(Paths.document, 'downloads', userId);
}

function savedDocument(directory) {
  const metadata = new File(directory, 'metadata.json');
  const file = new File(directory, 'document');
  if (!metadata.exists || !file.exists) return null;
  const { name, savedAt } = JSON.parse(metadata.textSync());
  if (typeof name !== 'string' || !Number.isFinite(savedAt)) return null;
  return { id: directory.name, name, savedAt, file };
}

export async function saveDocument(document) {
  const session = await getSession();
  const root = await downloadsDirectory(session);
  const bytes = await readDocument(document, { download: true });
  if ((await getSession())?.token !== session?.token) {
    throw new Error('Your account changed. Download the file again.');
  }
  const entry = new Directory(root, Crypto.randomUUID());
  entry.create({ intermediates: true });
  try {
    new File(entry, 'document').write(bytes);
    new File(entry, 'metadata.json').write(JSON.stringify({
      name: document.name,
      savedAt: Date.now(),
    }));
  } catch (err) {
    entry.delete();
    throw err;
  }
}

export async function listDownloads() {
  const root = await downloadsDirectory();
  if (!root.exists) return [];
  return root.list()
    .filter((entry) => entry instanceof Directory)
    .map(savedDocument)
    .filter(Boolean)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export async function readPdfForPreview(document, signal) {
  if (document.kind === 'saved') {
    const root = await downloadsDirectory();
    if (!/^[a-f0-9-]{36}$/i.test(document.id || '')) throw new Error('Invalid download.');
    const saved = savedDocument(new Directory(root, document.id));
    if (!saved) throw new Error('Download not found.');
    return saved.file.base64();
  }

  const bytes = await readDocument(document, { signal });
  const temporary = new File(Paths.cache, `preview-${Crypto.randomUUID()}.pdf`);
  try {
    temporary.write(bytes);
    return await temporary.base64();
  } finally {
    if (temporary.exists) temporary.delete();
  }
}
