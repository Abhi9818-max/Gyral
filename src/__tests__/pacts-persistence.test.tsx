import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { UserDataProvider, useUserData } from '@/context/user-data-context';

// Mock state for Supabase simulation
let mockAuthUser: { id: string; email: string } | null = null;
let mockDbPacts: Array<{
  id: string;
  user_id: string;
  text: string;
  date: string;
  is_completed: boolean;
  created_at?: string;
  shifted_count?: number;
  sub_tasks?: unknown;
}> = [];
let mockHasSubTasksColumn = false;
let mockSelectPactsError: { message: string } | null = null;
let mockInsertNetworkError = false;

vi.mock('@/utils/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: mockAuthUser },
        error: null,
      })),
      getSession: vi.fn(async () => ({
        data: { session: mockAuthUser ? { user: mockAuthUser } : null },
        error: null,
      })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    from: (table: string) => {
      if (table === 'pacts') {
        return {
          select: () => ({
            then: (resolve: (val: unknown) => unknown) => {
              if (mockSelectPactsError) {
                return Promise.resolve(resolve({ data: null, error: mockSelectPactsError }));
              }
              const rows = mockDbPacts.map((r) => {
                if (mockHasSubTasksColumn) return r;
                const copy = { ...r };
                delete copy.sub_tasks;
                return copy;
              });
              return Promise.resolve(resolve({ data: rows, error: null }));
            },
          }),
          insert: async (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
            if (mockInsertNetworkError) {
              return { data: null, error: { message: 'Failed to fetch' } };
            }
            const rows = Array.isArray(payload) ? payload : [payload];
            for (const row of rows) {
              if (!mockHasSubTasksColumn && 'sub_tasks' in row) {
                return {
                  data: null,
                  error: {
                    code: 'PGRST204',
                    message: "Could not find the 'sub_tasks' column of 'pacts' in the schema cache",
                  },
                };
              }
            }
            for (const row of rows) {
              mockDbPacts.push({
                id: String(row.id),
                user_id: String(row.user_id),
                text: String(row.text),
                date: String(row.date),
                is_completed: Boolean(row.is_completed),
                created_at: row.created_at ? String(row.created_at) : undefined,
                sub_tasks: row.sub_tasks,
              });
            }
            return { data: rows, error: null };
          },
          update: (updates: Record<string, unknown>) => ({
            eq: async (_col: string, id: string) => {
              if (!mockHasSubTasksColumn && 'sub_tasks' in updates) {
                return {
                  data: null,
                  error: {
                    code: 'PGRST204',
                    message: "Could not find the 'sub_tasks' column of 'pacts' in the schema cache",
                  },
                };
              }
              mockDbPacts = mockDbPacts.map((r) =>
                r.id === id ? { ...r, ...updates } : r
              );
              return { data: null, error: null };
            },
          }),
          delete: () => ({
            eq: async (_col: string, id: string) => {
              mockDbPacts = mockDbPacts.filter((r) => r.id !== id);
              return { data: null, error: null };
            },
          }),
        };
      }

      // Default mock for other tables
      const emptyResult = { data: [], error: null };
      const singleResult = { data: null, error: null };
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        single: () => Promise.resolve(singleResult),
        insert: () => Promise.resolve({ data: null, error: null }),
        update: () => chain,
        delete: () => chain,
        then: (resolve: (val: unknown) => unknown) => Promise.resolve(resolve(emptyResult)),
      };
      return chain;
    },
  }),
}));

const TODAY = (() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
})();

function TestHarness() {
  const { pacts, addPact, togglePact, isLoaded } = useUserData();
  const todays = pacts[TODAY] || [];

  return (
    <div>
      <div data-testid="loaded">{String(isLoaded)}</div>
      <div data-testid="pact-count">{todays.length}</div>
      <div data-testid="pacts-json">{JSON.stringify(todays)}</div>
      <button onClick={() => addPact('Morning Workout', TODAY, ['Push-ups 3x20', 'Run 20 mins'])}>
        Add Pact
      </button>
      {todays[0] && (
        <button onClick={() => togglePact(todays[0].id, TODAY)}>Toggle First</button>
      )}
    </div>
  );
}

describe('Pacts Persistence Across Reloads', () => {
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};
    const mockStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => {
        store[k] = String(v);
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {
        store = {};
      },
      key: (i: number) => Object.keys(store)[i] ?? null,
      get length() {
        return Object.keys(store).length;
      },
    };
    Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true });

    mockAuthUser = null;
    mockDbPacts = [];
    mockHasSubTasksColumn = false;
    mockSelectPactsError = null;
    mockInsertNetworkError = false;
  });

  it('persists pacts and subTasks even when Supabase pacts table lacks sub_tasks column', async () => {
    mockAuthUser = { id: 'user-123', email: 'test@example.com' };
    mockHasSubTasksColumn = false; // Simulate missing sub_tasks column in Supabase!

    const { unmount } = render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    await act(async () => {
      screen.getByText('Add Pact').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('pact-count').textContent).toBe('1');
      expect(mockDbPacts.length).toBe(1);
    });

    // Simulate full page refresh / app restart by unmounting & remounting
    unmount();

    render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');
    const loadedPacts = JSON.parse(screen.getByTestId('pacts-json').textContent || '[]');
    expect(loadedPacts[0].text).toBe('Morning Workout');
    expect(loadedPacts[0].subTasks).toHaveLength(2);
    expect(loadedPacts[0].subTasks[0].text).toBe('Push-ups 3x20');
  });

  it('keeps cached pacts when offline or when Supabase select errors on refresh', async () => {
    mockAuthUser = { id: 'user-456', email: 'offline@example.com' };
    mockInsertNetworkError = true;

    const { unmount } = render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    await act(async () => {
      screen.getByText('Add Pact').click();
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');
    expect(mockDbPacts.length).toBe(0); // Offline, not in DB yet

    // Refresh while still offline (select returns error)
    unmount();
    mockSelectPactsError = { message: 'Network error' };

    const offlineRender = render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');

    // Now come back online and refresh: pending pact merges and syncs to DB!
    offlineRender.unmount();
    mockSelectPactsError = null;
    mockInsertNetworkError = false;

    render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
      expect(mockDbPacts.length).toBe(1);
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');
  });

  it('persists pacts in Guest Mode across reloads', async () => {
    mockAuthUser = null;

    const { unmount } = render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    await act(async () => {
      screen.getByText('Add Pact').click();
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');

    unmount();

    render(
      <UserDataProvider>
        <TestHarness />
      </UserDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loaded').textContent).toBe('true');
    });

    expect(screen.getByTestId('pact-count').textContent).toBe('1');
    const loadedPacts = JSON.parse(screen.getByTestId('pacts-json').textContent || '[]');
    expect(loadedPacts[0].text).toBe('Morning Workout');
  });
});
