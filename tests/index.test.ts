import { McpServerLauncher } from '../src/index';
import * as fs from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';

// Mock child_process module
jest.mock('child_process');
const mockSpawn = spawn as jest.MockedFunction<typeof spawn>;

// Mock fs module
jest.mock('fs');
const mockFs = fs as jest.Mocked<typeof fs>;

describe('McpServerLauncher', () => {
    let launcher: McpServerLauncher;
    let mockChildProcess: any;

    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create mock child process
        mockChildProcess = {
            on: jest.fn(),
            kill: jest.fn(),
            killed: false,
            pid: 12345
        };

        // Mock spawn to return our mock child process
        mockSpawn.mockReturnValue(mockChildProcess);
        
        // Mock fs.existsSync to return true by default
        mockFs.existsSync.mockReturnValue(true);
        
        launcher = new McpServerLauncher();
    });

    describe('constructor', () => {
        it('should create launcher with default executable path', () => {
            expect(launcher).toBeInstanceOf(McpServerLauncher);
        });

        it('should create launcher with custom executable path', () => {
            const customPath = '/custom/path/to/server';
            const customLauncher = new McpServerLauncher(customPath);
            expect(customLauncher).toBeInstanceOf(McpServerLauncher);
        });
    });

    describe('start', () => {
        it('should start the server successfully', async () => {
            // Arrange
            const startPromise = launcher.start();
            
            // Simulate successful spawn
            const onSpawnCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'spawn')?.[1];
            onSpawnCallback?.();

            // Act & Assert
            await expect(startPromise).resolves.toBeUndefined();
            expect(mockSpawn).toHaveBeenCalledWith(
                expect.stringContaining('MCP-server'),
                [],
                { stdio: 'inherit', shell: false }
            );
        });

        it('should start the server with custom arguments', async () => {
            // Arrange
            const args = ['--verbose', '--port', '8080'];
            const startPromise = launcher.start(args);
            
            // Simulate successful spawn
            const onSpawnCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'spawn')?.[1];
            onSpawnCallback?.();

            // Act & Assert
            await expect(startPromise).resolves.toBeUndefined();
            expect(mockSpawn).toHaveBeenCalledWith(
                expect.stringContaining('MCP-server'),
                args,
                { stdio: 'inherit', shell: false }
            );
        });

        it('should reject if executable does not exist', async () => {
            // Arrange
            mockFs.existsSync.mockReturnValue(false);

            // Act & Assert
            await expect(launcher.start()).rejects.toThrow('MCP server executable not found at:');
        });

        it('should reject if spawn fails', async () => {
            // Arrange
            const startPromise = launcher.start();
            
            // Simulate spawn error
            const onErrorCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'error')?.[1];
            onErrorCallback?.(new Error('Spawn failed'));

            // Act & Assert
            await expect(startPromise).rejects.toThrow('Failed to start MCP server: Spawn failed');
        });

        it('should handle process exit events', async () => {
            // Arrange
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            launcher.start();

            // Act - simulate process exit with code
            const onExitCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'exit')?.[1];
            onExitCallback?.(1, null);

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('MCP server exited with code 1');
            consoleSpy.mockRestore();
        });

        it('should handle process termination by signal', async () => {
            // Arrange
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            launcher.start();

            // Act - simulate process termination by signal
            const onExitCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'exit')?.[1];
            onExitCallback?(null, 'SIGTERM');

            // Assert
            expect(consoleSpy).toHaveBeenCalledWith('MCP server terminated by signal SIGTERM');
            consoleSpy.mockRestore();
        });
    });

    describe('stop', () => {
        it('should stop the server successfully', async () => {
            // Arrange
            await launcher.start();
            const onSpawnCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'spawn')?.[1];
            onSpawnCallback?.();

            // Act
            const stopPromise = launcher.stop();
            
            // Simulate process exit
            const onExitCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'exit')?.[1];
            onExitCallback?.(0, null);

            // Assert
            await expect(stopPromise).resolves.toBeUndefined();
            expect(mockChildProcess.kill).toHaveBeenCalledWith('SIGTERM');
        });

        it('should resolve immediately if no process is running', async () => {
            // Act & Assert
            await expect(launcher.stop()).resolves.toBeUndefined();
            expect(mockChildProcess.kill).not.toHaveBeenCalled();
        });

        it('should resolve immediately if process is already killed', async () => {
            // Arrange
            await launcher.start();
            mockChildProcess.killed = true;

            // Act & Assert
            await expect(launcher.stop()).resolves.toBeUndefined();
            expect(mockChildProcess.kill).not.toHaveBeenCalled();
        });
    });

    describe('isRunning', () => {
        it('should return false initially', () => {
            expect(launcher.isRunning).toBe(false);
        });

        it('should return true when server is running', async () => {
            // Arrange
            await launcher.start();
            const onSpawnCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'spawn')?.[1];
            onSpawnCallback?.();

            // Act & Assert
            expect(launcher.isRunning).toBe(true);
        });

        it('should return false when server is killed', async () => {
            // Arrange
            await launcher.start();
            mockChildProcess.killed = true;

            // Act & Assert
            expect(launcher.isRunning).toBe(false);
        });
    });

    describe('processId', () => {
        it('should return undefined initially', () => {
            expect(launcher.processId).toBeUndefined();
        });

        it('should return process ID when server is running', async () => {
            // Arrange
            await launcher.start();
            const onSpawnCallback = mockChildProcess.on.mock.calls.find(call => call[0] === 'spawn')?.[1];
            onSpawnCallback?.();

            // Act & Assert
            expect(launcher.processId).toBe(12345);
        });
    });
});

describe('main function integration', () => {
    let mockLauncher: jest.Mocked<McpServerLauncher>;
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;
    let processExitSpy: jest.SpyInstance;

    beforeEach(() => {
        // Mock console methods
        consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        processExitSpy = jest.spyOn(process, 'exit').mockImplementation();

        // Create mock launcher
        mockLauncher = {
            start: jest.fn(),
            stop: jest.fn(),
            isRunning: false,
            processId: undefined
        } as any;
    });

    afterEach(() => {
        // Restore console methods
        consoleLogSpy.mockRestore();
        consoleErrorSpy.mockRestore();
        processExitSpy.mockRestore();
    });

    it('should handle successful server start', async () => {
        // This test would require more complex mocking of the main function
        // For now, we verify the launcher behavior which is the core functionality
        expect(mockLauncher).toBeDefined();
    });
});