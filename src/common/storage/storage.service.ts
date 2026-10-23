import { Injectable, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export type UploadedFile = {
  filename: string;
  originalname: string;
  mimetype: string;
  path: string;
  size: number;
};

@Injectable()
export class StorageService {
  private readonly uploadDir = path.resolve(process.cwd(), 'uploads');

  constructor() {
    this.ensureUploadDirExists();
  }

  private ensureUploadDirExists(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  saveFiles(files: UploadedFile[]): string[] {
    if (!files || files.length === 0) {
      throw new BadRequestException('Nenhum arquivo de foto foi enviado.');
    }
    return files.map((file) => `/uploads/${file.filename}`);
  }

  deleteFile(fileUrl: string): void {
    if (!fileUrl || !fileUrl.startsWith('/uploads/')) {
      return;
    }
    const fileName = path.basename(fileUrl);
    const filePath = path.join(this.uploadDir, fileName);

    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (error) {
        console.error(`Erro ao excluir arquivo no disco: ${filePath}`, error);
      }
    }
  }
}
