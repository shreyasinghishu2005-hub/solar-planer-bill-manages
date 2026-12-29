import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Safe local filesystem storage adapter (development counterpart to S3/Cloudinary).
 */
@Injectable()
export class StorageService {
  private readonly rootDir: string;

  constructor() {
    this.rootDir = path.resolve(process.env.STORAGE_ROOT || './storage');
    fs.mkdirSync(path.join(this.rootDir, 'documents'), { recursive: true });
  }

  saveBuffer(subFolder: string, originalName: string, buffer: Buffer): { storagePath: string; safeName: string } {
    const cleanName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueName = `${Date.now()}-${cleanName}`;
    const targetFolder = path.resolve(this.rootDir, subFolder);
    if (!targetFolder.startsWith(this.rootDir)) {
      throw new BadRequestException('Invalid storage path');
    }
    fs.mkdirSync(targetFolder, { recursive: true });
    const fullPath = path.join(targetFolder, uniqueName);
    fs.writeFileSync(fullPath, buffer);
    return {
      storagePath: path.relative(this.rootDir, fullPath).replace(/\\/g, '/'),
      safeName: cleanName,
    };
  }

  resolveSafeFile(relativeStoragePath: string): string {
    const resolved = path.resolve(this.rootDir, relativeStoragePath);
    if (!resolved.startsWith(this.rootDir) || !fs.existsSync(resolved)) {
      throw new NotFoundException('Stored file not found');
    }
    return resolved;
  }
}
