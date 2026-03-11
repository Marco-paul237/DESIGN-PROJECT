import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FileMetadata, SecurityMeta } from '../../../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_ROOT = path.join(__dirname, '../../data');
const HOT_STORAGE = path.join(STORAGE_ROOT, 'hot');
const COLD_STORAGE = path.join(STORAGE_ROOT, 'cold');

// Ensure storage directories exist
[STORAGE_ROOT, HOT_STORAGE, COLD_STORAGE].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

export class StorageService {
  private metadata: Map<string, FileMetadata> = new Map();

  async uploadFile(file: Buffer, meta: Omit<FileMetadata, 'id' | 'createdAt' | 'updatedAt'>): Promise<FileMetadata> {
    const id = Math.random().toString(36).substr(2, 9);
    const now = new Date().toISOString();
    
    const fileMetadata: FileMetadata = {
      ...meta,
      id,
      createdAt: now,
      updatedAt: now,
    };

    const targetDir = fileMetadata.security.isSensitive ? HOT_STORAGE : HOT_STORAGE; // Simplified for now
    fs.writeFileSync(path.join(targetDir, id), file);
    
    this.metadata.set(id, fileMetadata);
    return fileMetadata;
  }

  async getFile(id: string): Promise<{ buffer: Buffer; meta: FileMetadata } | null> {
    const meta = this.metadata.get(id);
    if (!meta) return null;

    const buffer = fs.readFileSync(path.join(HOT_STORAGE, id));
    return { buffer, meta };
  }

  async archiveFile(id: string): Promise<boolean> {
    const meta = this.metadata.get(id);
    if (!meta) return false;

    const source = path.join(HOT_STORAGE, id);
    const dest = path.join(COLD_STORAGE, id);
    
    if (fs.existsSync(source)) {
      fs.renameSync(source, dest);
      return true;
    }
    return false;
  }

  getAllFiles(): FileMetadata[] {
    return Array.from(this.metadata.values());
  }
}

export const storageService = new StorageService();
