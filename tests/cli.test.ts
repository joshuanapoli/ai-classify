import { parseArgs, ClassConfig, CliOptions } from '../src/cli';

// Mock process.argv and commander
const originalArgv = process.argv;
const originalExit = process.exit;
const originalConsoleError = console.error;

beforeEach(() => {
  process.exit = jest.fn() as any;
  console.error = jest.fn();
});

afterEach(() => {
  process.argv = originalArgv;
  process.exit = originalExit;
  console.error = originalConsoleError;
});

describe('CLI Parser', () => {
  test('should parse valid arguments correctly', () => {
    process.argv = [
      'node',
      'script.js',
      'test-dir',
      '--class', 'trains',
      '--to', '/path/trains',
      '--class', 'planes', 
      '--to', '/path/planes'
    ];

    const result = parseArgs();

    expect(result).toEqual({
      directory: 'test-dir',
      classes: [
        { name: 'trains', destination: '/path/trains' },
        { name: 'planes', destination: '/path/planes' }
      ]
    });
  });

  test('should parse short options correctly', () => {
    process.argv = [
      'node',
      'script.js', 
      'test-dir',
      '-c', 'trains',
      '-t', '/path/trains',
      '-c', 'planes',
      '-t', '/path/planes'
    ];

    const result = parseArgs();

    expect(result).toEqual({
      directory: 'test-dir',
      classes: [
        { name: 'trains', destination: '/path/trains' },
        { name: 'planes', destination: '/path/planes' }
      ]
    });
  });

  test('should handle full sentence class descriptions', () => {
    process.argv = [
      'node',
      'script.js',
      'test-dir',
      '--class', 'Transportation vehicles that travel on rails',
      '--to', '/path/trains',
      '--class', 'Large open areas of grassland',
      '--to', '/path/plains'
    ];

    const result = parseArgs();

    expect(result.classes).toHaveLength(2);
    expect(result.classes[0].name).toBe('Transportation vehicles that travel on rails');
    expect(result.classes[1].name).toBe('Large open areas of grassland');
  });

  test('should error with insufficient classes', () => {
    process.argv = [
      'node',
      'script.js',
      'test-dir',
      '--class', 'trains',
      '--to', '/path/trains'
    ];

    parseArgs();

    expect(console.error).toHaveBeenCalledWith(
      'Error: At least 2 classes must be provided using --class or -c'
    );
  });

  test('should error with mismatched class/to pairs', () => {
    process.argv = [
      'node', 
      'script.js',
      'test-dir',
      '--class', 'trains',
      '--class', 'planes',
      '--to', '/path/trains'
    ];

    parseArgs();

    expect(console.error).toHaveBeenCalledWith(
      'Error: Each --class must have a corresponding --to destination'
    );
    expect(console.error).toHaveBeenCalledWith(
      'Found 2 classes and 1 destinations'
    );
  });
});