
import { Injectable, signal } from '@angular/core';

export interface MediaRecord {
  id?: number;
  data: string; // base64 string
  name: string;
  type: 'photo' | 'video';
  label?: string;
}

@Injectable({
  providedIn: 'root'
})
export class IndexedDbService {
  private db: IDBDatabase | null = null;
  private dbName = 'inxs-media-db';
  private storeName = 'media-store';
  isDbReady = signal(false);

  constructor() {
    this.initDb();
  }

  private initDb() {
    const request = indexedDB.open(this.dbName, 1);

    request.onerror = (event) => {
      console.error('IndexedDB error:', request.error);
    };

    request.onsuccess = (event) => {
      this.db = request.result;
      this.isDbReady.set(true);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(this.storeName)) {
        db.createObjectStore(this.storeName, { keyPath: 'id', autoIncrement: true });
      }
    };
  }

  private async waitForDb(): Promise<void> {
    if (this.isDbReady()) return;
    return new Promise(resolve => {
      const check = () => {
        if (this.isDbReady()) {
          resolve();
        } else {
          setTimeout(check, 50);
        }
      };
      check();
    });
  }

  async addMedia(media: Omit<MediaRecord, 'id'>): Promise<number> {
    await this.waitForDb();
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject('DB not initialized');
        return;
      }
      const transaction = this.db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.add(media);
      request.onsuccess = () => {
        resolve(request.result as number);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getMedia(id: number): Promise<MediaRecord | undefined> {
    await this.waitForDb();
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject('DB not initialized');
        return;
      }
      const transaction = this.db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(id);
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async deleteMedia(id: number): Promise<void> {
    await this.waitForDb();
    return new Promise((resolve, reject) => {
       if (!this.db) {
        reject('DB not initialized');
        return;
      }
      const transaction = this.db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);
      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}
