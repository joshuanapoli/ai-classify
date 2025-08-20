import { Command } from "commander";

export interface ClassConfig {
  name: string;
  destination: string;
}

export interface CliOptions {
  classes: ClassConfig[];
  directory: string;
}

export function parseArgs(): CliOptions {
  const program = new Command();

  const classOptions: string[] = [];
  const toOptions: string[] = [];

  program
    .name("ai-classify")
    .description(
      "Classify directory content using natural language descriptions",
    )
    .version("1.0.0")
    .argument("<directory>", "Directory to classify")
    .option(
      "-c, --class <class>",
      "Class name/description for classification (use multiple times)",
      (value, previous) => {
        classOptions.push(value);
        return classOptions;
      },
    )
    .option(
      "-t, --to <destination>",
      "Destination directory for the class (use multiple times)",
      (value, previous) => {
        toOptions.push(value);
        return toOptions;
      },
    )
    .helpOption("-h, --help", "Display help for command");

  program.parse();

  const directory = program.args[0];

  if (classOptions.length < 2) {
    console.error(
      "Error: At least 2 classes must be provided using --class or -c",
    );
    program.help();
  }

  if (classOptions.length !== toOptions.length) {
    console.error(
      "Error: Each --class must have a corresponding --to destination",
    );
    console.error(
      `Found ${classOptions.length} classes and ${toOptions.length} destinations`,
    );
    program.help();
  }

  const classConfigs: ClassConfig[] = classOptions.map((name, index) => ({
    name,
    destination: toOptions[index],
  }));

  return {
    classes: classConfigs,
    directory,
  };
}
