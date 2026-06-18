import { describe, it, expect, vi, beforeEach } from 'vitest';
import { insertValues } from '../insert-values.js';

function createMockClient() {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({ rowCount: 1 }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('insertValues', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects to the database', async () => {
    await insertValues(mockClient);
    expect(mockClient.connect).toHaveBeenCalledOnce();
  });

  it('creates the employees table before inserting', async () => {
    await insertValues(mockClient);

    const firstQuerySql = mockClient.query.mock.calls[0][0];
    expect(firstQuerySql).toContain('CREATE TABLE IF NOT EXISTS employees');
  });

  it('inserts two employees with correct values', async () => {
    await insertValues(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(([arg]) => {
      if (typeof arg === 'object' && arg.text) {
        return arg.text.includes('INSERT INTO employees');
      }
      return false;
    });
    expect(insertCalls).toHaveLength(2);

    expect(insertCalls[0][0].values).toEqual([106, 'Ibrahim', 2000, '2019-03-10', 'm']);
    expect(insertCalls[1][0].values).toEqual([107, 'Ali', 3000, '2019-04-10', 'm']);
  });

  it('uses parameterized insert queries', async () => {
    await insertValues(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(([arg]) => {
      if (typeof arg === 'object' && arg.text) {
        return arg.text.includes('INSERT INTO employees');
      }
      return false;
    });
    insertCalls.forEach(([query]) => {
      expect(query.text).toContain('$1');
      expect(query.text).toContain('$5');
    });
  });

  it('always closes the connection', async () => {
    await insertValues(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('closes connection on error and rethrows', async () => {
    mockClient.query.mockRejectedValue(new Error('Insert failed'));

    await expect(insertValues(mockClient)).rejects.toThrow('Insert failed');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
