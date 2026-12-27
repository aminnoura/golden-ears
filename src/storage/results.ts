import AsyncStorage from '@react-native-async-storage/async-storage';

export type StoredResult = {
  id: string;
  date: string; // ISO
  maxHz: number | null;
  age: number | null;
  ceilingReached: boolean;
};

const RESULTS_KEY = 'results-v1';
const AGE_KEY = 'age-v1';

export async function loadResults(): Promise<StoredResult[]> {
  const raw = await AsyncStorage.getItem(RESULTS_KEY);
  return raw ? (JSON.parse(raw) as StoredResult[]) : [];
}

export async function saveResult(r: Omit<StoredResult, 'id' | 'date'>): Promise<StoredResult> {
  const result: StoredResult = { ...r, id: String(Date.now()), date: new Date().toISOString() };
  const all = await loadResults();
  await AsyncStorage.setItem(RESULTS_KEY, JSON.stringify([result, ...all].slice(0, 100)));
  return result;
}

export async function clearResults(): Promise<void> {
  await AsyncStorage.removeItem(RESULTS_KEY);
}

export async function loadAge(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(AGE_KEY);
  return raw ? Number(raw) : null;
}

export async function saveAge(age: number | null): Promise<void> {
  if (age == null) await AsyncStorage.removeItem(AGE_KEY);
  else await AsyncStorage.setItem(AGE_KEY, String(age));
}
