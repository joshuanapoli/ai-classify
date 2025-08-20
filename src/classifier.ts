import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { FileContent } from "./file-reader";
import { ClassConfig } from "./cli";

const Classification = z.object({
  rationale: z
    .string()
    .describe("Explanation of why this classification was chosen"),
  classNumber: z
    .number()
    .describe(
      "The number (1-based) of the class that best describes the content",
    ),
});

export class Classifier {
  private openai: OpenAI;

  constructor(apiKey?: string) {
    this.openai = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
  }

  async classify(
    contents: FileContent[],
    classes: ClassConfig[],
  ): Promise<string> {
    try {
      const userContent = this.buildUserContent(contents, classes);

      const response = await this.openai.responses.parse({
        model: "gpt-5-nano-2025-08-07",
        input: [
          {
            role: "system",
            content:
              "You are a content classifier. Analyze the provided directory contents and classify them into one of the given categories.",
          },
          {
            role: "user",
            content: userContent,
          },
        ],
        text: {
          format: zodTextFormat(Classification, "classification"),
        },
      });

      const result = response.output_parsed;

      if (!result) {
        throw new Error("No classification received from OpenAI");
      }

      if (result.classNumber < 1 || result.classNumber > classes.length) {
        throw new Error(
          `Invalid class number received: ${result.classNumber}. Must be between 1 and ${classes.length}`,
        );
      }

      const selectedClass = classes[result.classNumber - 1];
      console.log(`Classification: ${selectedClass.name}`);
      console.log(`Rationale: ${result.rationale}`);

      return selectedClass.name;
    } catch (error) {
      throw new Error(
        `Classification failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private buildUserContent(
    contents: FileContent[],
    classes: ClassConfig[],
  ): any[] {
    const contentItems: any[] = [];

    for (const file of contents) {
      if (file.base64Data) {
        contentItems.push({
          type: "input_file",
          filename: file.filename,
          file_data: file.base64Data,
        });
      }
    }

    const textContent = this.buildTextPrompt(contents, classes);
    contentItems.push({
      type: "input_text",
      text: textContent,
    });

    return contentItems;
  }

  private buildTextPrompt(
    contents: FileContent[],
    classes: ClassConfig[],
  ): string {
    let prompt =
      "Please classify the following directory contents into one of these categories:\n\n";

    classes.forEach((classConfig, index) => {
      prompt += `${index + 1}. ${classConfig.name}\n`;
    });

    prompt += "\nDirectory contents:\n";

    for (const file of contents) {
      if (!file.base64Data) {
        prompt += `\nFile: ${file.filename} (${file.type})\n`;
        prompt += `Content: ${file.content.substring(0, 1000)}${file.content.length > 1000 ? "..." : ""}\n`;
      } else {
        prompt += `\nFile: ${file.filename} (${file.type}) - attached as file\n`;
      }
    }

    prompt +=
      "\nAnalyze the content and provide your classification with rationale.";

    return prompt;
  }
}
