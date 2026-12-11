type StoredReport = { id: string };

async function supportOutboxStorage<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, complete: (result: T) => void) => void,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('posmivo-support', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('outbox');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('outbox', mode);
      let result: T;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error);
      run(transaction.objectStore('outbox'), (value) => { result = value; });
    });
  } finally {
    db.close();
  }
}

export function updateSupportOutbox<T extends StoredReport>(key: string, update?: (reports: T[]) => T[]) {
  return supportOutboxStorage<T[]>(update ? 'readwrite' : 'readonly', (store, complete) => {
    const request = store.get(key);
    request.onsuccess = () => {
      const reports: T[] = request.result ?? [];
      if (!update) return complete(reports);
      const next = update(reports);
      if (next.length) store.put(next, key);
      else store.delete(key);
      complete(next);
    };
  });
}
