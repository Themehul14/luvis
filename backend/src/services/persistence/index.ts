import { InMemoryPersistence } from './InMemoryPersistence';
import { PersistenceAdapter } from './types';

let adapter: PersistenceAdapter | null = null;

export const getPersistenceAdapter = (): PersistenceAdapter => {
  if (!adapter) {
    adapter = new InMemoryPersistence();
  }
  return adapter;
};

export const setPersistenceAdapter = (instance: PersistenceAdapter) => {
  adapter = instance;
};

export * from './types';
export * from './InMemoryPersistence';
