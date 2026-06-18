import { describe, it, expect, vi, beforeEach } from 'vitest';
import { selectAll } from '../select-star.js';

function createMockClient(rows = []) {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({ rows }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('selectAll', () => {
  it('connects and runs SELECT * FROM student', async () => {
    const mockClient = createMockClient([{ id: 1, name: 'Alice' }]);

    await selectAll(mockClient);

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockClient.query).toHaveBeenCalledWith('SELECT * FROM student');
  });

  it('returns the rows from the query', async () => {
    const expectedRows = [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ];
    const mockClient = createMockClient(expectedRows);

    const result = await selectAll(mockClient);
    expect(result).toEqual(expectedRows);
  });

  it('returns empty array when no rows', async () => {
    const mockClient = createMockClient([]);

    const result = await selectAll(mockClient);
    expect(result).toEqual([]);
  });

  it('always closes the connection', async () => {
    const mockClient = createMockClient();

    await selectAll(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection on error and rethrows', async () => {
    const mockClient = createMockClient();
    mockClient.query.mockRejectedValue(new Error('Table not found'));

    await expect(selectAll(mockClient)).rejects.toThrow('Table not found');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
