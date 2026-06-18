import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testConnection } from '../connection-test.js';

function createMockClient(queryResult = { rows: [{ solution: 2 }] }) {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue(queryResult),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('testConnection', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects, queries, and returns the solution', async () => {
    const result = await testConnection(mockClient);

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockClient.query).toHaveBeenCalledWith('SELECT 1 + 1 AS solution');
    expect(result).toBe(2);
  });

  it('always closes the connection', async () => {
    await testConnection(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection even on connect failure', async () => {
    mockClient.connect.mockRejectedValue(new Error('Connection refused'));

    await expect(testConnection(mockClient)).rejects.toThrow('Connection refused');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection even on query failure', async () => {
    mockClient.query.mockRejectedValue(new Error('Query error'));

    await expect(testConnection(mockClient)).rejects.toThrow('Query error');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
