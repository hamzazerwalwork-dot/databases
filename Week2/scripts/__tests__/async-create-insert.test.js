import { describe, it, expect, vi, beforeEach } from 'vitest';
import { seedDatabase } from '../async-create-insert.js';

function createMockClient() {
  return {
    connect: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockResolvedValue({
      rowCount: 1,
      rows: [
        { student_number: 3333, student_name: 'Henriata', grade: 8.5 },
        { student_number: 4444, student_name: 'Benno', grade: 8.3 },
      ],
    }),
    end: vi.fn().mockResolvedValue(undefined),
  };
}

describe('seedDatabase (Week2 async-create-insert)', () => {
  let mockClient;

  beforeEach(() => {
    mockClient = createMockClient();
  });

  it('connects to the database', async () => {
    await seedDatabase(mockClient);
    expect(mockClient.connect).toHaveBeenCalledOnce();
  });

  it('creates both students and teachers tables', async () => {
    await seedDatabase(mockClient);

    const queries = mockClient.query.mock.calls.map(([sql]) =>
      typeof sql === 'string' ? sql : ''
    );
    expect(queries.some((q) => q.includes('CREATE TABLE IF NOT EXISTS students'))).toBe(true);
    expect(queries.some((q) => q.includes('CREATE TABLE IF NOT EXISTS teachers'))).toBe(true);
  });

  it('inserts two students with upsert (ON CONFLICT DO UPDATE)', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO students')
    );
    expect(insertCalls).toHaveLength(2);

    insertCalls.forEach(([sql]) => {
      expect(sql).toContain('ON CONFLICT (student_number) DO UPDATE SET');
      expect(sql).toContain('EXCLUDED.student_name');
    });
  });

  it('passes correct student values', async () => {
    await seedDatabase(mockClient);

    const insertCalls = mockClient.query.mock.calls.filter(
      ([sql]) => typeof sql === 'string' && sql.includes('INSERT INTO students')
    );

    expect(insertCalls[0][1]).toEqual([4444, 'Benno', '1995-04-26', 8.3, 'm']);
    expect(insertCalls[1][1]).toEqual([3333, 'Henriata', '1998-05-12', 8.5, 'f']);
  });

  it('runs a SELECT query after inserts', async () => {
    await seedDatabase(mockClient);

    const selectCall = mockClient.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('SELECT * FROM students ORDER BY student_number')
    );
    expect(selectCall).toBeDefined();
  });

  it('always closes the connection', async () => {
    await seedDatabase(mockClient);
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('rethrows and closes on error', async () => {
    mockClient.connect.mockRejectedValue(new Error('DB down'));

    await expect(seedDatabase(mockClient)).rejects.toThrow('DB down');
    expect(mockClient.end).toHaveBeenCalledOnce();
  });
});
