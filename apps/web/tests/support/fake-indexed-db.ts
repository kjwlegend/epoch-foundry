import {
  METADATA_STORE,
  SLOT_STORE,
  type IndexedSaveSlotRecord
} from "../../src/application/session/indexed-db-schema";

type FakeStoreName = typeof SLOT_STORE | typeof METADATA_STORE;
export type FakeOperation =
  | "add"
  | "get"
  | "getAll"
  | "put"
  | "delete"
  | "clear";

/**
 * Deterministic transaction harness for the real IndexedDbSaveRepository.
 * It stages both stores, commits only on transaction completion, and aborts
 * by discarding the staged maps. This is structural evidence, not native IDB.
 */
export class DeterministicIndexedDbFactory {
  private readonly database = new DeterministicDatabase();

  open(): IDBOpenDBRequest {
    const request = new FakeOpenRequest();
    queueMicrotask(() => {
      request.result = this.database.asDatabase();
      request.onupgradeneeded?.();
      request.onsuccess?.();
    });
    return request.asOpenRequest();
  }

  failNext(operation: FakeOperation): void {
    this.database.failNext(operation);
  }

  tamperNextSlotReadback(slotId: string, canonical: string): void {
    this.database.tamperNextSlotReadback(slotId, canonical);
  }

  durableSlotIds(): string[] {
    return this.database.durableSlotIds();
  }

  durableActiveSlotId(): string | null {
    return this.database.durableActiveSlotId();
  }
}

class DeterministicDatabase {
  private readonly durable = new Map<
    FakeStoreName,
    Map<string, unknown>
  >();
  private nextFailure: FakeOperation | null = null;
  private tamperedReadback: {
    readonly slotId: string;
    readonly canonical: string;
  } | null = null;

  asDatabase(): IDBDatabase {
    return new FakeDatabaseHandle(this) as unknown as IDBDatabase;
  }

  createStore(name: FakeStoreName): void {
    if (!this.durable.has(name)) this.durable.set(name, new Map());
  }

  hasStore(name: FakeStoreName): boolean {
    return this.durable.has(name);
  }

  begin(
    names: FakeStoreName | readonly FakeStoreName[],
    mode: IDBTransactionMode
  ): FakeTransaction {
    const scope = typeof names === "string" ? [names] : [...names];
    for (const name of scope) this.createStore(name);
    return new FakeTransaction(this, scope, mode);
  }

  failNext(operation: FakeOperation): void {
    this.nextFailure = operation;
  }

  consumeFailure(operation: FakeOperation): boolean {
    if (this.nextFailure !== operation) return false;
    this.nextFailure = null;
    return true;
  }

  tamperNextSlotReadback(slotId: string, canonical: string): void {
    this.tamperedReadback = { slotId, canonical };
  }

  tamperValue(
    name: FakeStoreName,
    key: string,
    value: unknown
  ): unknown {
    if (
      name === SLOT_STORE &&
      this.tamperedReadback?.slotId === key &&
      value &&
      typeof value === "object"
    ) {
      const tampered = {
        ...(value as Record<string, unknown>),
        canonical: this.tamperedReadback.canonical
      };
      this.tamperedReadback = null;
      return tampered;
    }
    return value;
  }

  commit(
    scope: readonly FakeStoreName[],
    working: ReadonlyMap<FakeStoreName, Map<string, unknown>>
  ): void {
    for (const name of scope) {
      const values = working.get(name);
      if (!values) throw new Error(`Missing staged store ${name}`);
      this.durable.set(name, cloneMap(values));
    }
  }

  readStore(name: FakeStoreName): Map<string, unknown> {
    const values = this.durable.get(name);
    if (!values) throw new Error(`Missing durable store ${name}`);
    return values;
  }

  durableSlotIds(): string[] {
    return [...this.readStore(SLOT_STORE).keys()].sort();
  }

  durableActiveSlotId(): string | null {
    const metadata = this.readStore(METADATA_STORE).get("active-slot-id") as
      | { value?: unknown }
      | undefined;
    return typeof metadata?.value === "string" ? metadata.value : null;
  }
}

class FakeDatabaseHandle {
  readonly objectStoreNames = {
    contains: (name: string) =>
      this.database.hasStore(name as FakeStoreName)
  };

  constructor(private readonly database: DeterministicDatabase) {}

  createObjectStore(name: string): IDBObjectStore {
    this.database.createStore(name as FakeStoreName);
    return {} as IDBObjectStore;
  }

  transaction(
    names: string | string[],
    mode: IDBTransactionMode
  ): IDBTransaction {
    return this.database.begin(
      names as FakeStoreName | readonly FakeStoreName[],
      mode
    ) as unknown as IDBTransaction;
  }

  close(): void {}
}

class FakeTransaction {
  oncomplete: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  readonly mode: IDBTransactionMode;
  private pending = 0;
  private finished = false;
  private aborted = false;
  private readonly working: Map<FakeStoreName, Map<string, unknown>>;

  constructor(
    private readonly database: DeterministicDatabase,
    readonly scope: readonly FakeStoreName[],
    mode: IDBTransactionMode
  ) {
    this.mode = mode;
    this.working = new Map(
      scope.map((name) => [name, cloneMap(database.readStore(name))])
    );
  }

  objectStore(name: string): IDBObjectStore {
    if (!this.scope.includes(name as FakeStoreName)) {
      throw new Error(`Store ${name} is outside transaction scope`);
    }
    return new FakeObjectStore(
      this,
      name as FakeStoreName
    ) as unknown as IDBObjectStore;
  }

  abort(): void {
    if (this.finished || this.aborted) {
      const error = new Error("Transaction is no longer active");
      error.name = "InvalidStateError";
      throw error;
    }
    this.aborted = true;
    this.onabort?.();
  }

  readStore(name: FakeStoreName): Map<string, unknown> {
    const values = this.working.get(name);
    if (!values) throw new Error(`Missing staged store ${name}`);
    return values;
  }

  readValue(name: FakeStoreName, key: string): unknown {
    return this.database.tamperValue(
      name,
      key,
      this.readStore(name).get(key)
    );
  }

  enqueue<T>(
    operation: FakeOperation,
    execute: () => T
  ): IDBRequest {
    const request = new FakeRequest<T>();
    this.pending += 1;
    queueMicrotask(() => {
      if (this.aborted) {
        request.fail(new Error("Transaction aborted"));
        this.pending -= 1;
        return;
      }
      if (this.database.consumeFailure(operation)) {
        request.fail(new Error(`Injected IndexedDB ${operation} failure`));
        this.pending -= 1;
        this.failTransaction();
        return;
      }
      try {
        request.succeed(execute());
        this.pending -= 1;
        this.scheduleCompletion();
      } catch (error) {
        request.fail(error);
        this.pending -= 1;
        this.failTransaction();
      }
    });
    return request.asRequest();
  }

  private scheduleCompletion(): void {
    queueMicrotask(() => {
      if (this.pending !== 0 || this.finished || this.aborted) return;
      this.finished = true;
      if (this.mode === "readwrite") {
        this.database.commit(this.scope, this.working);
      }
      this.oncomplete?.();
    });
  }

  private failTransaction(): void {
    if (this.aborted || this.finished) return;
    this.aborted = true;
    this.onerror?.();
    this.onabort?.();
  }
}

class FakeObjectStore {
  constructor(
    private readonly transaction: FakeTransaction,
    private readonly name: FakeStoreName
  ) {}

  add(value: IndexedSaveSlotRecord | { key: string; value: string }): IDBRequest {
    return this.transaction.enqueue("add", () => {
      const key = keyOf(this.name, value);
      const store = this.transaction.readStore(this.name);
      if (store.has(key)) throw new Error(`Duplicate key ${key}`);
      store.set(key, cloneValue(value));
      return key;
    });
  }

  put(value: IndexedSaveSlotRecord | { key: string; value: string }): IDBRequest {
    return this.transaction.enqueue("put", () => {
      const key = keyOf(this.name, value);
      this.transaction.readStore(this.name).set(key, cloneValue(value));
      return key;
    });
  }

  get(key: string): IDBRequest {
    return this.transaction.enqueue("get", () =>
      cloneValue(this.transaction.readValue(this.name, key))
    );
  }

  getAll(): IDBRequest {
    return this.transaction.enqueue("getAll", () =>
      [...this.transaction.readStore(this.name).values()].map(cloneValue)
    );
  }

  delete(key: string): IDBRequest {
    return this.transaction.enqueue("delete", () => {
      this.transaction.readStore(this.name).delete(key);
      return undefined;
    });
  }

  clear(): IDBRequest {
    return this.transaction.enqueue("clear", () => {
      this.transaction.readStore(this.name).clear();
      return undefined;
    });
  }
}

class FakeRequest<T = unknown> {
  result!: T;
  error: Error | null = null;
  onsuccess: (() => void) | null = null;
  onerror: (() => void) | null = null;

  succeed(value: T): void {
    this.result = value;
    this.onsuccess?.();
  }

  fail(error: unknown): void {
    this.error = error instanceof Error ? error : new Error(String(error));
    this.onerror?.();
  }

  asRequest(): IDBRequest {
    return this as unknown as IDBRequest;
  }
}

class FakeOpenRequest {
  result!: IDBDatabase;
  onupgradeneeded: (() => void) | null = null;
  onsuccess: (() => void) | null = null;

  asOpenRequest(): IDBOpenDBRequest {
    return this as unknown as IDBOpenDBRequest;
  }
}

function keyOf(
  name: FakeStoreName,
  value: IndexedSaveSlotRecord | { key: string; value: string }
): string {
  return name === SLOT_STORE
    ? (value as IndexedSaveSlotRecord).id
    : (value as { key: string }).key;
}

function cloneMap(
  source: ReadonlyMap<string, unknown>
): Map<string, unknown> {
  return new Map(
    [...source.entries()].map(([key, value]) => [key, cloneValue(value)])
  );
}

function cloneValue<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}
