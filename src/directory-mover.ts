import * as fs from "fs";
import * as path from "path";

export class DirectoryMover {
  async moveDirectory(
    sourceDir: string,
    destinationBase: string,
  ): Promise<string> {
    const sourceName = path.basename(sourceDir);
    const fullDestination = path.join(destinationBase, sourceName);

    await this.ensureDirectoryExists(destinationBase);

    if (await this.pathExists(fullDestination)) {
      throw new Error(`Destination already exists: ${fullDestination}`);
    }

    await fs.promises.rename(sourceDir, fullDestination);

    return fullDestination;
  }

  private async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.promises.access(dirPath);
    } catch {
      await fs.promises.mkdir(dirPath, { recursive: true });
    }
  }

  private async pathExists(filePath: string): Promise<boolean> {
    try {
      await fs.promises.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
