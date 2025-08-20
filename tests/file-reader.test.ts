import * as fs from 'fs';
import * as path from 'path';
import { FileReader, FileContent } from '../src/file-reader';

// Mock fs and sharp
jest.mock('fs', () => ({
  promises: {
    readdir: jest.fn(),
    stat: jest.fn(),
    readFile: jest.fn(),
  },
  existsSync: jest.fn().mockReturnValue(false), // Add existsSync for sharp
}));
jest.mock('sharp');

const mockReaddir = fs.promises.readdir as jest.MockedFunction<typeof fs.promises.readdir>;
const mockStat = fs.promises.stat as jest.MockedFunction<typeof fs.promises.stat>;
const mockReadFile = fs.promises.readFile as jest.MockedFunction<typeof fs.promises.readFile>;

describe('FileReader', () => {
  let fileReader: FileReader;
  let tempDir: string;

  beforeEach(() => {
    fileReader = new FileReader();
    tempDir = '/tmp/test-dir';
    jest.clearAllMocks();
  });

  describe('readDirectory', () => {
    test('should read text files correctly', async () => {
      mockReaddir.mockResolvedValue(['file1.txt', 'file2.md'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);
      mockReadFile
        .mockResolvedValueOnce('Text content 1' as any)
        .mockResolvedValueOnce('# Markdown content' as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        filename: 'file1.txt',
        type: 'text',
        content: 'Text content 1'
      });
      expect(result[1]).toEqual({
        filename: 'file2.md', 
        type: 'markdown',
        content: '# Markdown content'
      });
    });

    test('should read PDF files as base64', async () => {
      const mockBuffer = Buffer.from('fake pdf content');
      mockReaddir.mockResolvedValue(['document.pdf'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);
      mockReadFile.mockResolvedValue(mockBuffer as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe('document.pdf');
      expect(result[0].type).toBe('pdf');
      expect(result[0].content).toBe('PDF file: document.pdf');
      expect(result[0].base64Data).toBe(`data:application/pdf;base64,${mockBuffer.toString('base64')}`);
    });

    test('should handle image files with sharp metadata', async () => {
      const sharp = require('sharp');
      sharp.mockReturnValue({
        metadata: jest.fn().mockResolvedValue({ width: 800, height: 600 })
      });

      mockReaddir.mockResolvedValue(['image.png'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        filename: 'image.png',
        type: 'image',
        content: 'Image file: image.png, format: .png, dimensions: 800x600'
      });
    });

    test('should handle image files when sharp fails', async () => {
      const sharp = require('sharp');
      sharp.mockReturnValue({
        metadata: jest.fn().mockRejectedValue(new Error('Sharp error'))
      });

      mockReaddir.mockResolvedValue(['image.jpg'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        filename: 'image.jpg',
        type: 'image', 
        content: 'Image file: image.jpg, format: .jpg (metadata unavailable)'
      });
    });

    test('should skip unsupported file types', async () => {
      mockReaddir.mockResolvedValue(['file.exe', 'file.mp4'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(0);
    });

    test('should skip directories', async () => {
      mockReaddir.mockResolvedValue(['subdir', 'file.txt'] as any);
      mockStat
        .mockResolvedValueOnce({ isFile: () => false } as any)
        .mockResolvedValueOnce({ isFile: () => true } as any);
      mockReadFile.mockResolvedValue('content' as any);

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe('file.txt');
    });

    test('should handle file read errors gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockReaddir.mockResolvedValue(['file.txt'] as any);
      mockStat.mockResolvedValue({ isFile: () => true } as any);
      mockReadFile.mockRejectedValue(new Error('Read error'));

      const result = await fileReader.readDirectory(tempDir);

      expect(result).toHaveLength(0);
      expect(consoleSpy).toHaveBeenCalledWith('Warning: Could not read file file.txt: Error: Read error');
      
      consoleSpy.mockRestore();
    });
  });
});