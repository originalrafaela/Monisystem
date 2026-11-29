import { demoIncidents, demoProfile, categoryIds, categoryLabels, demoRegions } from './components/demo-data';
import type { Report, UserPreferences } from './domain/entities';
export const incidents = [...demoIncidents];
export const profile = demoProfile;
export let currentProfile = profile;
export function selectProfile(empty: boolean) { currentProfile = empty ? { ...profile, id: 'conta-sem-publicacoes', nickname: 'Visitante da comunidade' } : profile; }
export const categories = categoryIds.map(id => ({ id, label: categoryLabels[id], alertDurationSeconds: 3600, groupingDistanceMeters: 100, groupingWindowSeconds: 3600 }));
export const regions = Object.entries(demoRegions).map(([id, name]) => ({ id, name, boundary: [] }));
export const emptyPreferences: UserPreferences = { followedRegionIds: [], followedCategoryIds: [], priorityCategoryIds: [], notificationsEnabled: false };
export const reports: Report[] = incidents.map((item, index) => ({ ...item, id: 'relato-' + index, incidentId: item.id, publicProfileId: index === 1 ? 'outra-pessoa' : profile.id, name: ['Alagamento na praça central', 'Árvore caída no Jardim das Flores', 'Iluminação na Zona Norte'][index]!, photo: { storagePath: 'ilustracao-local', contentType: 'image/png', width: 640, height: 360 }, description: ['Alagamento próximo à praça central. Relato fictício para avaliação visual.', 'Árvore caída ocupando parte da via no Jardim das Flores. Exemplo fictício.', 'Iluminação danificada na Zona Norte. Exemplo de relato encerrado.'][index]! }));
export const illustration = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#F5F5F5"/><path d="M0 250H640" stroke="#202020" stroke-width="100"/><path d="M0 250H640" stroke="#FFC400" stroke-width="5" stroke-dasharray="40 30"/><path d="M320 65l65 110H255Z" fill="#FFC400" stroke="#202020" stroke-width="5"/><text x="320" y="150" text-anchor="middle" font-size="50" fill="#D9232E">!</text><text x="320" y="330" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#202020">Ilustração fictícia · MoniSystem</text></svg>`);

// Exemplos fora do período e de outro autor não devem aparecer no perfil.
reports.push({ ...reports[0]!, id: 'fora-periodo', incidentId: 'incidente-antigo', name: 'Publicação antiga', createdAt: Date.now() - 15 * 86400000 });
