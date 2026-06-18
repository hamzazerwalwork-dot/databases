import { describe, it, expect, vi, beforeEach } from 'vitest';
import { queryDatabase } from '../sql-injection.js';

function createMockClient(employeeCount = '3') {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockImplementation((sql, params) => {
      if (typeof sql === 'string' && sql.includes('SELECT COUNT(*)')) {
        return Promise.resolve({ rows: [{ count: employeeCount }] });
      }
      if (typeof sql === 'string' && sql.includes('SELECT * FROM employees WHERE')) {
        return Promise.resolve({
          rows: [
            { employee_id: 101, name: 'John Doe', salary: 50000, department: 'Engineering' },
          ],
        });
      }
      return Promise.resolve({ rows: [] });
    }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('queryDatabase', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects to the database', async () => {
    await queryDatabase(mockClient, '101');
    expect(mockClient.connect).toHaveBeenCalledOnce();
  });

  it('creates the employees table', async () => {
    await queryDatabase(mockClient, '101');

    const createCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('CREATE TABLE IF NOT EXISTS employees')
    );
    expect(createCall).toBeDefined();
  });

  it('checks existing data count', async () => {
    await queryDatabase(mockClient, '101');

    const countCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('SELECT COUNT(*)')
    );
    expect(countCall).toBeDefined();
  });

  it('skips sample data insertion when data exists', async () => {
    await queryDatabase(mockClient, '101');

    const insertCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes("INSERT INTO employees")
    );
    expect(insertCall).toBeUndefined();
  });

  it('inserts sample data when table is empty', async () => {
    mockClient = createMockClient('0');

    await queryDatabase(mockClient, '101');

    const insertCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes("INSERT INTO employees")
    );
    expect(insertCall).toBeDefined();
  });

  it('uses parameterized query for the safe approach', async () => {
    await queryDatabase(mockClient, '101');

    const safeQuery = mockClient.query.mock.calls.find(
      ([sql, params]) =>
        typeof sql === 'string' &&
        sql.includes('WHERE employee_id = $1') &&
        params !== undefined
    );
    expect(safeQuery).toBeDefined();
    expect(safeQuery[1]).toEqual(['101']);
  });

  it('returns the query result', async () => {
    const result = await queryDatabase(mockClient, '101');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].name).toBe('John Doe');
  });

  it('always closes the connection', async () => {
    await queryDatabase(mockClient, '101');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('rethrows and closes on error', async () => {
    mockClient.connect.mockRejectedValue(new Error('Auth failed'));

    await expect(queryDatabase(mockClient, '101')).rejects.toThrow('Auth failed');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
