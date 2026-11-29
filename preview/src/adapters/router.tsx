import { useSyncExternalStore } from 'react';
type Target = string | { pathname: string; params?: Record<string, string> };
const listeners = new Set<() => void>();
let current = window.location.hash.slice(1) || '/';
function sync() { current = window.location.hash.slice(1) || '/'; listeners.forEach(fn => fn()); }
window.addEventListener('hashchange', sync);
function go(target: Target) { const value = typeof target === 'string' ? target : target.pathname + '?' + new URLSearchParams(target.params).toString(); window.location.hash = value; sync(); }
export const router = { push: go, replace: go, navigate: go };
export function useRoute() { return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => current); }
export function useLocalSearchParams<T>() { return Object.fromEntries(new URLSearchParams(useRoute().split('?')[1])) as T; }
