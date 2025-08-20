import * as fs from "fs";
import * as path from "path";
import sharp from "sharp";

export interface FileContent {
  filename: string;
  type: string;
  content: string;
  base64Data?: string;
}

export class FileReader {
  async readDirectory(dirPath: string): Promise<FileContent[]> {
    const files = await fs.promises.readdir(dirPath);
    const contents: FileContent[] = [];

    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stats = await fs.promises.stat(filePath);

      if (stats.isFile()) {
        try {
          const content = await this.readFile(filePath);
          if (content) {
            contents.push(content);
          }
        } catch (error) {
          console.warn(`Warning: Could not read file ${file}: ${error}`);
        }
      }
    }

    return contents;
  }

  private async readFile(filePath: string): Promise<FileContent | null> {
    const ext = path.extname(filePath).toLowerCase();
    const filename = path.basename(filePath);

    switch (ext) {
      case ".txt":
      case ".md":
        return this.readTextFile(filePath, filename, ext);
      case ".pdf":
        return this.readPdfFile(filePath, filename);
      case ".png":
      case ".jpg":
      case ".jpeg":
      case ".webp":
      case ".gif":
        return this.readImageFile(filePath, filename, ext);
      default:
        return null;
    }
  }

  private async readTextFile(
    filePath: string,
    filename: string,
    ext: string,
  ): Promise<FileContent> {
    const content = await fs.promises.readFile(filePath, "utf-8");
    return {
      filename,
      type: ext === ".md" ? "markdown" : "text",
      content,
    };
  }

  private async readPdfFile(
    filePath: string,
    filename: string,
  ): Promise<FileContent> {
    const buffer = await fs.promises.readFile(filePath);
    const base64String = buffer.toString("base64");
    return {
      filename,
      type: "pdf",
      content: `PDF file: ${filename}`,
      base64Data: `data:application/pdf;base64,${base64String}`,
    };
  }

  private async readImageFile(
    filePath: string,
    filename: string,
    ext: string,
  ): Promise<FileContent> {
    try {
      const metadata = await sharp(filePath).metadata();
      const description = `Image file: ${filename}, format: ${ext}, dimensions: ${metadata.width}x${metadata.height}`;

      return {
        filename,
        type: "image",
        content: description,
      };
    } catch (error) {
      return {
        filename,
        type: "image",
        content: `Image file: ${filename}, format: ${ext} (metadata unavailable)`,
      };
    }
  }
}
