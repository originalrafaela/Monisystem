import { useState } from 'react';
import { router } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import type { CategoryId, Coordinates } from '../domain/entities';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { FeedbackState } from '../components/FeedbackState';
import { IncidentCard } from '../components/IncidentCard';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { useIncidentFeed } from '../components/useIncidentFeed';
import { categoryIds, categoryLabels, demoRegions } from '../components/demo-data';
import { APP_POLICY } from '../config/app';
import { ui } from '../components/theme';
export default function OccurrencesScreen() {
  const { services, demo, categories, regions, catalogError, refreshCatalog, currentLocation } = useMobile();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState<number>(APP_POLICY.initialFeedRadiusMeters);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const feed = useIncidentFeed(center, category, region, radius);
  async function locate() {
    if (!services || locating) return;
    setLocating(true); setLocationError('');
    try { setCenter(await currentLocation()); }
    catch (e) { setLocationError(e instanceof Error ? e.message : 'Localização indisponível. Verifique as configurações Android.'); }
    finally { setLocating(false); }
  }
  const availableCategories = demo ? categoryIds.map(id => ({ id, label: categoryLabels[id] })) : categories;
  const availableRegions = demo ? Object.entries(demoRegions).map(([id, name]) => ({ id, name })) : regions;
  return <Screen><View style={ui.row}><Text style={ui.title}>No seu radar</Text><Button title="Meu perfil" secondary onPress={() => router.navigate('/perfil')} /></View>
    <View style={ui.row}><Button title="Publicar ocorrência" onPress={() => router.navigate('/publicar')} /><Button title={filtersOpen ? 'Fechar filtros' : 'Filtros'} expanded={filtersOpen} secondary selected={filtersOpen || !!category || !!region} onPress={() => setFiltersOpen(!filtersOpen)} /></View>
    {demo && <DemoBanner />}
    {!demo && !center && <Button title="Usar localização atual" loading={locating} secondary onPress={() => void locate()} />}
    {!!locationError && <><Text style={ui.body} accessibilityLiveRegion="polite">{locationError}</Text><Button title="Tentar localização novamente" loading={locating} secondary onPress={() => void locate()} />{locationError.includes('bloqueada') && <Button title="Abrir configurações Android" secondary onPress={() => { void Linking.openSettings().catch(() => setLocationError('Abra as configurações do Android manualmente.')); }} />}</>}
    {!!catalogError && <><Text style={ui.body}>{catalogError}</Text><Button title="Recarregar categorias e regiões" secondary onPress={() => void refreshCatalog()} /></>}
    {(category || region) && !filtersOpen && <Text style={ui.caption}>Filtros ativos · {category ? availableCategories.find(item => item.id === category)?.label : 'Todas as categorias'} · {region ? availableRegions.find(item => item.id === region)?.name : 'Todas as regiões'}</Text>}
    {filtersOpen && <View style={ui.card}><Text style={ui.heading}>Filtros do feed</Text><Text style={ui.label}>Raio de busca</Text><View style={ui.row}>{[1_000, 3_000, 5_000, 10_000].map(value => <Button key={value} title={`${value / 1000} km`} selected={radius === value} secondary={radius !== value} onPress={() => setRadius(value)} />)}</View><Text style={ui.label}>Categorias</Text>{!availableCategories.length && <Text style={ui.caption}>Nenhuma categoria oficial foi carregada.</Text>}<View style={ui.row}><Button title="Todas" selected={!category} secondary={!!category} onPress={() => setCategory(null)} />{availableCategories.map(item => <Button key={item.id} title={item.label} selected={category === item.id} secondary={category !== item.id} onPress={() => setCategory(item.id)} />)}</View>
    <Text style={ui.label}>Regiões</Text>{!availableRegions.length && <Text style={ui.caption}>Nenhuma região oficial foi carregada.</Text>}<View style={ui.row}><Button title="Todas as regiões" selected={!region} secondary={!!region} onPress={() => setRegion(null)} />{availableRegions.map(item => <Button key={item.id} title={item.name} secondary={region !== item.id} selected={region === item.id} onPress={() => setRegion(item.id)} />)}</View>
    <Button title="Limpar filtros" secondary onPress={() => { setCategory(null); setRegion(null); setRadius(APP_POLICY.initialFeedRadiusMeters); }} /></View>}
    <Button title="Atualizar lista" loading={feed.busy} disabled={!demo && !center} onPress={() => void feed.refresh()} secondary />
    {!!feed.error && <Text style={ui.body} accessibilityLiveRegion="polite">{feed.error}</Text>}
    {feed.busy && !feed.items.length ? <FeedbackState status="loading" onRetry={() => void feed.refresh()} /> : feed.items.length ? feed.items.map(incident => <IncidentCard key={incident.id} incident={incident} center={center} />) : (demo || center) ? feed.error ? <FeedbackState status="error" onRetry={() => void feed.refresh()} /> : <FeedbackState status="empty" /> : <View style={ui.card}><Text style={ui.body}>Sua localização será usada somente para esta consulta. O local de uma nova publicação será confirmado separadamente.</Text></View>}
    {feed.hasMore && <Button title="Carregar mais ocorrências" loading={feed.busy} secondary onPress={() => void feed.loadMore()} />}
    <Button title="Histórico e indicadores" secondary onPress={() => router.push('/historico')} />
  </Screen>;
}
