# Classify

A TypeScript command-line application that classifies directory content using OpenAI and moves directories based on the classification.

## Installation

```bash
yarn install
yarn build
```

## Setup

Set your OpenAI API key as an environment variable:

```bash
export OPENAI_API_KEY=your_api_key_here
```

## Usage

```bash
yarn start <directory> --class <class1> --to <destination1> --class <class2> --to <destination2> [...]
```

### Example

```bash
yarn start ./my-photos --class plains --to ~/plains --class trains --to ~/trains --class automobiles --to ~/automobiles
```

This will:

1. Read all supported files (pdf, txt, md, png, jpeg, webp, gif) in `./my-photos`
2. Send the content to OpenAI for classification
3. Move the directory to the appropriate destination based on the classification

Use `find` to iterate over a list of directories. For example, if you have a directory for each candidate, you can classify the candidates by which job they are applying to, like this:

```bash
find "~/hiring/candidates" -maxdepth 1 -type d -exec yarn node dist/index.js --class 'Full Stack Software Engineer job applicant' --to ~/swe --class 'Product UI/UX Designer job applicant' --to ~/uiux {} \;
```

## Requirements

- At least 2 classes must be provided
- Each `--class` must have a corresponding `--to` destination
- Directory must contain at least one supported file
- OpenAI API key must be set

## Supported File Types

- Text: `.txt`, `.md`
- PDF: `.pdf`
- Images: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`
