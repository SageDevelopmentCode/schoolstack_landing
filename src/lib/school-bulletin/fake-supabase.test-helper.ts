/**
 * Tiny chainable stand-in for the Supabase query builder, for bulletin unit tests.
 * Every awaited query calls `handler` with what was asked for.
 */
export type FakeQuery = {
  table: string;
  op: "select" | "insert" | "update" | "delete";
  payload?: unknown;
  filters: { method: string; column: string; value: unknown }[];
  head: boolean;
};

export type FakeResult = { data?: unknown; error?: { message: string } | null; count?: number };

export function createFakeSupabase(handler: (query: FakeQuery) => FakeResult) {
  const calls: FakeQuery[] = [];

  function builder(table: string) {
    const query: FakeQuery = { table, op: "select", filters: [], head: false };
    const run = () => {
      calls.push(query);
      const result = handler(query);
      return { data: result.data ?? null, error: result.error ?? null, count: result.count };
    };
    const chain: Record<string, unknown> = {
      select(_columns?: string, options?: { head?: boolean }) {
        if (options?.head) query.head = true;
        return chain;
      },
      insert(payload: unknown) {
        query.op = "insert";
        query.payload = payload;
        return chain;
      },
      update(payload: unknown) {
        query.op = "update";
        query.payload = payload;
        return chain;
      },
      delete() {
        query.op = "delete";
        return chain;
      },
      order: () => chain,
      limit: () => chain,
      single: async () => run(),
      maybeSingle: async () => run(),
      then(resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) {
        return Promise.resolve().then(run).then(resolve, reject);
      },
    };
    for (const method of ["eq", "neq", "in", "gte", "lte", "is", "or", "not"]) {
      chain[method] = (column: string, value?: unknown) => {
        query.filters.push({ method, column, value });
        return chain;
      };
    }
    return chain;
  }

  const client = {
    from: (table: string) => builder(table),
    auth: {
      admin: {
        getUserById: async () => ({ data: { user: null }, error: null }),
      },
    },
    storage: {
      from: () => ({
        createSignedUrl: async () => ({ data: { signedUrl: "https://signed.test/file" }, error: null }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
  };

  return { client: client as never, calls };
}

export function filterValue(query: FakeQuery, column: string, method = "eq"): unknown {
  return query.filters.find((filter) => filter.column === column && filter.method === method)?.value;
}
