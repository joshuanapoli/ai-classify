import { Classifier } from '../src/classifier';
import { FileContent } from '../src/file-reader';
import { ClassConfig } from '../src/cli';

// Mock OpenAI
jest.mock('openai');

describe('Classifier', () => {
  let classifier: Classifier;
  let mockOpenAI: any;
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    const OpenAI = require('openai');
    mockOpenAI = {
      responses: {
        parse: jest.fn()
      }
    };
    OpenAI.mockImplementation(() => mockOpenAI);
    
    classifier = new Classifier('fake-api-key');
    consoleSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
    jest.clearAllMocks();
  });

  describe('classify', () => {
    const sampleContents: FileContent[] = [
      {
        filename: 'train.txt',
        type: 'text',
        content: 'This is about locomotives and railways.'
      },
      {
        filename: 'document.pdf',
        type: 'pdf', 
        content: 'PDF file: document.pdf',
        base64Data: 'data:application/pdf;base64,fake-data'
      }
    ];

    const sampleClasses: ClassConfig[] = [
      { name: 'Transportation vehicles that travel on rails', destination: '/trains' },
      { name: 'Large open areas of grassland', destination: '/plains' },
      { name: 'Motor vehicles with four wheels', destination: '/automobiles' }
    ];

    test('should classify content successfully', async () => {
      const mockResponse = {
        output_parsed: {
          rationale: 'The content discusses locomotives and railways, which are clearly related to trains.',
          classNumber: 1
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      const result = await classifier.classify(sampleContents, sampleClasses);

      expect(result).toBe('Transportation vehicles that travel on rails');
      expect(consoleSpy).toHaveBeenCalledWith('Classification: Transportation vehicles that travel on rails');
      expect(consoleSpy).toHaveBeenCalledWith('Rationale: The content discusses locomotives and railways, which are clearly related to trains.');
    });

    test('should call OpenAI with correct parameters', async () => {
      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 2
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await classifier.classify(sampleContents, sampleClasses);

      expect(mockOpenAI.responses.parse).toHaveBeenCalledWith({
        model: 'gpt-5-nano-2025-08-07',
        input: [
          {
            role: 'system',
            content: 'You are a content classifier. Analyze the provided directory contents and classify them into one of the given categories.'
          },
          {
            role: 'user',
            content: expect.arrayContaining([
              {
                type: 'input_file',
                filename: 'document.pdf',
                file_data: 'data:application/pdf;base64,fake-data'
              },
              {
                type: 'input_text',
                text: expect.stringContaining('1. Transportation vehicles that travel on rails')
              }
            ])
          }
        ],
        text: {
          format: expect.any(Object)
        }
      });
    });

    test('should build prompt with numbered classes correctly', async () => {
      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 1
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await classifier.classify(sampleContents, sampleClasses);

      const call = mockOpenAI.responses.parse.mock.calls[0][0];
      const userContent = call.input[1].content;
      const textItem = userContent.find((item: any) => item.type === 'input_text');
      
      expect(textItem.text).toContain('1. Transportation vehicles that travel on rails');
      expect(textItem.text).toContain('2. Large open areas of grassland');
      expect(textItem.text).toContain('3. Motor vehicles with four wheels');
      expect(textItem.text).toContain('File: train.txt (text)');
      expect(textItem.text).toContain('File: document.pdf (pdf) - attached as file');
    });

    test('should throw error for invalid class number (too low)', async () => {
      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 0
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await expect(classifier.classify(sampleContents, sampleClasses))
        .rejects.toThrow('Invalid class number received: 0. Must be between 1 and 3');
    });

    test('should throw error for invalid class number (too high)', async () => {
      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 4
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await expect(classifier.classify(sampleContents, sampleClasses))
        .rejects.toThrow('Invalid class number received: 4. Must be between 1 and 3');
    });

    test('should throw error when no classification received', async () => {
      mockOpenAI.responses.parse.mockResolvedValue({ output_parsed: null });

      await expect(classifier.classify(sampleContents, sampleClasses))
        .rejects.toThrow('No classification received from OpenAI');
    });

    test('should throw error when OpenAI call fails', async () => {
      mockOpenAI.responses.parse.mockRejectedValue(new Error('API Error'));

      await expect(classifier.classify(sampleContents, sampleClasses))
        .rejects.toThrow('Classification failed: API Error');
    });

    test('should handle content without base64Data', async () => {
      const textOnlyContents: FileContent[] = [
        {
          filename: 'simple.txt',
          type: 'text',
          content: 'Simple text content'
        }
      ];

      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 1
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await classifier.classify(textOnlyContents, sampleClasses);

      const call = mockOpenAI.responses.parse.mock.calls[0][0];
      const userContent = call.input[1].content;
      
      // Should only have text content, no file attachments
      expect(userContent).toHaveLength(1);
      expect(userContent[0].type).toBe('input_text');
    });

    test('should truncate long content in prompt', async () => {
      const longContent = 'a'.repeat(2000);
      const longContents: FileContent[] = [
        {
          filename: 'long.txt',
          type: 'text',
          content: longContent
        }
      ];

      const mockResponse = {
        output_parsed: {
          rationale: 'Test rationale',
          classNumber: 1
        }
      };
      mockOpenAI.responses.parse.mockResolvedValue(mockResponse);

      await classifier.classify(longContents, sampleClasses);

      const call = mockOpenAI.responses.parse.mock.calls[0][0];
      const userContent = call.input[1].content;
      const textItem = userContent.find((item: any) => item.type === 'input_text');
      
      expect(textItem.text).toContain('a'.repeat(1000) + '...');
    });
  });
});