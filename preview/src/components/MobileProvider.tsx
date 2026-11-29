import { createContext, useContext, useState, useCallback, type PropsWithChildren } from 'react';
import type { Coordinates, Incident, UserPreferences } from '../domain/entities';
import type { AuthService, ProfileService, ReportService, CatalogService, PhotoService, MetricsService } from '../services/contracts';
import * as fixtures from '../fixtures';
export interface MobileServices { auth: AuthService; profile: ProfileService; reports: ReportService; catalog: CatalogService; photos: PhotoService; metrics: MetricsService; capturePhoto(): Promise<string>; currentLocation(): Promise<Coordinates>; resolvePhoto(path: string): Promise<string>; }
const ok = <T,>(value: T) => ({ ok: true as const, value });
const page = <T,>(items: readonly T[]) => ok({ items, nextCursor: null });
let preferences = fixtures.emptyPreferences;
const services: MobileServices = {
 auth: { signInWithGoogle: async () => ok({ uid: 'ficticio', publicProfileId: fixtures.currentProfile.id }), signOut: async () => ok(undefined), observeSession: () => () => {} },
 profile: { getOwnProfile: async () => ok(fixtures.currentProfile), updateOwnProfile: async () => ok(fixtures.currentProfile), getPreferences: async () => ok(preferences), savePreferences: async value => { preferences = value; return ok(value); } },
 catalog: { getCategories: async () => ok(fixtures.categories), getRegions: async () => ok(fixtures.regions) },
 reports: {
 getFeed: async query => page(fixtures.incidents.filter(item => (!query.categoryIds.length || query.categoryIds.includes(item.categoryId)) && (!query.regionIds.length || query.regionIds.includes(item.regionId)))),
 getIncidentReports: async id => page(fixtures.reports.filter(item => item.incidentId === id)),
 getRegionalHistory: async query => page(fixtures.reports.filter(item => item.regionId === query.regionId && (!query.categoryIds.length || query.categoryIds.includes(item.categoryId)))),
 create: async input => { const now = Date.now(); const id = 'simulado-' + now; const incident: Incident = { id, categoryId: input.categoryId, location: input.location, regionId: 'centro', geohash: 'ficticio', reportCount: 1, state: 'active', createdAt: now, updatedAt: now, alertExpiresAt: now + 3600000, deleteAfter: now + 86400000 }; fixtures.incidents.unshift(incident); const report = { ...fixtures.reports[0]!, ...incident, id: 'relato-' + id, incidentId: id, description: input.description, name: input.name, publicProfileId: fixtures.currentProfile.id }; fixtures.reports.unshift(report); return ok(report); }
 },
 photos: { upload: async () => ok({ uploadId: 'simulado', photo: fixtures.reports[0]!.photo }), discard: async () => ok(undefined) },
 metrics: { getRegionalMetrics: async (regionId, ids) => ok(fixtures.categories.filter(cat => !ids.length || ids.includes(cat.id)).map(cat => { const rows = fixtures.reports.filter(row => row.regionId === regionId && row.categoryId === cat.id); return { regionId, categoryId: cat.id, periodStart: Date.now() - 604800000, periodEnd: Date.now(), reportCount: rows.length, incidentCount: rows.length, updatedAt: Date.now() }; })) },
 capturePhoto: async () => fixtures.illustration, currentLocation: async () => ({ latitude: -23.55, longitude: -46.63 }), resolvePhoto: async () => fixtures.illustration,
};
function usePreviewState() {
 const [entered, setEntered] = useState(false);
 const [currentProfile, setCurrentProfile] = useState(fixtures.currentProfile);
 const selectPreviewAccount = (empty: boolean) => { fixtures.selectProfile(empty); setCurrentProfile(fixtures.currentProfile); setEntered(true); setRevision(value => value + 1); };
 const [incidents, setIncidents] = useState<readonly Incident[]>(fixtures.incidents);
 const [prefs, setPreferences] = useState<UserPreferences>(preferences);
 const [revision, setRevision] = useState(0);
 const rememberIncidents = useCallback((items: readonly Incident[]) => setIncidents(previous => Array.from(new Map([...previous, ...items].map(item => [item.id, item])).values())), []);
 return { currentProfile, selectPreviewAccount, services, demo: false, loading: false, configurationError: '', entered, enter: () => setEntered(true), leave: () => setEntered(false), incidents, rememberIncidents, categories: fixtures.categories, regions: fixtures.regions, catalogError: '', refreshCatalog: async () => {}, preferences: prefs, setPreferences, revision, reportPublished: () => setRevision(value => value + 1) };
}
const Context = createContext<ReturnType<typeof usePreviewState> | null>(null);
export function MobileProvider({ children }: PropsWithChildren) { const state = usePreviewState(); return <Context.Provider value={state}>{children}</Context.Provider>; }
export function useMobile() { const state = useContext(Context); if (!state) throw Error('Prévia sem contexto'); return state; }
