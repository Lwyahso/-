// ============================================
// 文件存储抽象层
// Phase 1: 本地文件系统，保留 OSS 接口
// ============================================

import { writeFile, mkdir, unlink } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'public/uploads';

export interface StorageAdapter {
  saveFile(buffer: Buffer, filename: string, contentType?: string): Promise<string>;
  deleteFile(url: string): Promise<void>;
  getFileUrl(key: string): string;
}

// ============================================
// 本地存储实现
// ============================================

class LocalStorage implements StorageAdapter {
  private baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = baseDir;
  }

  async saveFile(buffer: Buffer, filename: string): Promise<string> {
    const ext = filename.split('.').pop() || 'bin';
    const key = `${uuidv4()}.${ext}`;
    const filePath = join(process.cwd(), this.baseDir, key);

    // 确保目录存在
    await mkdir(join(process.cwd(), this.baseDir), { recursive: true });
    await writeFile(filePath, buffer);

    return `/${this.baseDir}/${key}`;
  }

  async deleteFile(url: string): Promise<void> {
    const filename = url.replace(/^\//, ''); // 去掉开头的 /
    const filePath = join(process.cwd(), filename);
    try {
      await unlink(filePath);
    } catch {
      // 文件可能已被删除，忽略
    }
  }

  getFileUrl(key: string): string {
    return key.startsWith('/') ? key : `/${key}`;
  }
}

// ============================================
// OSS 存储实现（Phase 3 实现）
// ============================================

class OSSStorage implements StorageAdapter {
  // TODO: Phase 3 — 集成 ali-oss SDK
  async saveFile(_buffer: Buffer, _filename: string, _contentType?: string): Promise<string> {
    throw new Error('OSS storage not implemented yet. Switch to local storage or implement OSS integration.');
  }

  async deleteFile(_url: string): Promise<void> {
    throw new Error('OSS storage not implemented yet.');
  }

  getFileUrl(key: string): string {
    return key;
  }
}

// ============================================
// 工厂函数
// ============================================

let storageInstance: StorageAdapter | null = null;

export function getStorage(): StorageAdapter {
  if (storageInstance) return storageInstance;

  const storageType = process.env.STORAGE_TYPE || 'local';
  if (storageType === 'local') {
    storageInstance = new LocalStorage(UPLOAD_DIR);
  } else if (storageType === 'oss') {
    storageInstance = new OSSStorage();
  } else {
    console.warn(`[Storage] Unknown STORAGE_TYPE "${storageType}", falling back to local`);
    storageInstance = new LocalStorage(UPLOAD_DIR);
  }

  return storageInstance;
}

/**
 * 便捷方法
 */
export async function saveFile(buffer: Buffer, filename: string, contentType?: string): Promise<string> {
  return getStorage().saveFile(buffer, filename, contentType);
}

export async function deleteFile(url: string): Promise<void> {
  return getStorage().deleteFile(url);
}

export function getFileUrl(key: string): string {
  return getStorage().getFileUrl(key);
}
