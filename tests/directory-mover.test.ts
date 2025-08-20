import * as fs from 'fs';
import * as path from 'path';
import { DirectoryMover } from '../src/directory-mover';

// Mock fs
jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    mkdir: jest.fn(),
    rename: jest.fn(),
  },
}));

const mockAccess = fs.promises.access as jest.MockedFunction<typeof fs.promises.access>;
const mockMkdir = fs.promises.mkdir as jest.MockedFunction<typeof fs.promises.mkdir>;
const mockRename = fs.promises.rename as jest.MockedFunction<typeof fs.promises.rename>;

describe('DirectoryMover', () => {
  let mover: DirectoryMover;

  beforeEach(() => {
    mover = new DirectoryMover();
    jest.resetAllMocks();
  });

  describe('moveDirectory', () => {
    test('should move directory successfully', async () => {
      const sourceDir = '/tmp/source/mydir';
      const destinationBase = '/tmp/destination';
      const expectedPath = '/tmp/destination/mydir';

      // Mock that destination base doesn't exist initially
      mockAccess
        .mockRejectedValueOnce(new Error('Not found'))  // destinationBase doesn't exist
        .mockRejectedValueOnce(new Error('Not found')); // fullDestination doesn't exist

      mockMkdir.mockResolvedValue(undefined as any);
      mockRename.mockResolvedValue(undefined);

      const result = await mover.moveDirectory(sourceDir, destinationBase);

      expect(result).toBe(expectedPath);
      expect(mockMkdir).toHaveBeenCalledWith(destinationBase, { recursive: true });
      expect(mockRename).toHaveBeenCalledWith(sourceDir, expectedPath);
    });

    test('should work when destination base already exists', async () => {
      const sourceDir = '/tmp/source/mydir';
      const destinationBase = '/tmp/destination';
      const expectedPath = '/tmp/destination/mydir';

      // Mock that destination base exists, but fullDestination doesn't
      mockAccess
        .mockResolvedValueOnce(undefined)               // destinationBase exists
        .mockRejectedValueOnce(new Error('Not found')); // fullDestination doesn't exist

      mockRename.mockResolvedValue(undefined);

      const result = await mover.moveDirectory(sourceDir, destinationBase);

      expect(result).toBe(expectedPath);
      expect(mockMkdir).not.toHaveBeenCalled();
      expect(mockRename).toHaveBeenCalledWith(sourceDir, expectedPath);
    });

    test('should throw error if destination already exists', async () => {
      const sourceDir = '/tmp/source/mydir';
      const destinationBase = '/tmp/destination';

      // Mock that both destination base and fullDestination exist
      mockAccess
        .mockResolvedValueOnce(undefined)  // destinationBase exists
        .mockResolvedValueOnce(undefined); // fullDestination exists

      await expect(mover.moveDirectory(sourceDir, destinationBase))
        .rejects.toThrow('Destination already exists: /tmp/destination/mydir');

      expect(mockRename).not.toHaveBeenCalled();
    });

    test('should handle mkdir errors', async () => {
      const sourceDir = '/tmp/source/mydir';
      const destinationBase = '/tmp/destination';

      mockAccess
        .mockRejectedValueOnce(new Error('Not found'))  // destinationBase doesn't exist
        .mockRejectedValueOnce(new Error('Not found')); // fullDestination doesn't exist

      mockMkdir.mockRejectedValue(new Error('Permission denied'));

      await expect(mover.moveDirectory(sourceDir, destinationBase))
        .rejects.toThrow('Permission denied');
    });

    test('should handle rename errors', async () => {
      const sourceDir = '/tmp/source/mydir';
      const destinationBase = '/tmp/destination';

      mockAccess
        .mockResolvedValueOnce(undefined)               // destinationBase exists (ensureDirectoryExists)
        .mockRejectedValueOnce(new Error('Not found')); // fullDestination doesn't exist (pathExists)

      mockRename.mockRejectedValueOnce(new Error('Cross-device link'));

      await expect(mover.moveDirectory(sourceDir, destinationBase))
        .rejects.toThrow('Cross-device link');
    });

    test('should extract basename correctly', async () => {
      const sourceDir = '/very/long/path/to/mydir';
      const destinationBase = '/dest';
      const expectedPath = '/dest/mydir';

      mockAccess
        .mockResolvedValueOnce(undefined)               // destinationBase exists
        .mockRejectedValueOnce(new Error('Not found')); // fullDestination doesn't exist

      mockRename.mockResolvedValue(undefined);

      const result = await mover.moveDirectory(sourceDir, destinationBase);

      expect(result).toBe(expectedPath);
      expect(mockRename).toHaveBeenCalledWith(sourceDir, expectedPath);
    });
  });
});