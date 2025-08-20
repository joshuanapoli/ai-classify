#!/usr/bin/env node

import * as fs from "fs";
import * as path from "path";
import { parseArgs } from "./cli";
import { FileReader } from "./file-reader";
import { Classifier } from "./classifier";
import { DirectoryMover } from "./directory-mover";

async function main() {
  try {
    const options = parseArgs();

    if (!process.env.OPENAI_API_KEY) {
      console.error("Error: OPENAI_API_KEY environment variable is required");
      process.exit(1);
    }

    const targetDir = path.resolve(options.directory);

    if (!(await pathExists(targetDir))) {
      console.error(`Error: Directory does not exist: ${targetDir}`);
      process.exit(1);
    }

    const stats = await fs.promises.stat(targetDir);
    if (!stats.isDirectory()) {
      console.error(`Error: Path is not a directory: ${targetDir}`);
      process.exit(1);
    }

    console.log(`Reading contents of directory: ${targetDir}`);
    const fileReader = new FileReader();
    const contents = await fileReader.readDirectory(targetDir);

    if (contents.length === 0) {
      console.error("Error: No supported files found in directory");
      process.exit(1);
    }

    console.log(`Found ${contents.length} supported files`);
    console.log("Classifying content...");

    const classifier = new Classifier();
    const classification = await classifier.classify(contents, options.classes);

    const targetClass = options.classes.find((c) => c.name === classification);
    if (!targetClass) {
      console.error(
        `Error: Classification failed - received unknown class: ${classification}`,
      );
      process.exit(1);
    }

    console.log(`Classification result: ${classification}`);
    console.log(`Moving directory to: ${targetClass.destination}`);

    const mover = new DirectoryMover();
    const finalPath = await mover.moveDirectory(
      targetDir,
      targetClass.destination,
    );

    console.log(`Successfully moved directory to: ${finalPath}`);
  } catch (error) {
    console.error(
      `Error: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
}

if (require.main === module) {
  main();
}
