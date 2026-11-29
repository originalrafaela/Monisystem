import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Linking, Text, TextInput, View } from 'react-native';
import type { CategoryId } from '../domain/entities';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { categoryIds, categoryLabels } from '../components/demo-data';
import { PublicationAttempt, validateCoordinates } from '../components/publication';
import { colors, ui } from '../components/theme';
export default function PublishScreen() {
  const { services, demo, entered, categories, reportPublished, currentLocation, catalogError, refreshCatalog } = useMobile();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [locationError, setLocationError] = useState('');
  const attempt = useMemo(() => services ? new PublicationAttempt(services.photos, services.reports) : null, [services]);
  const [locked, setLocked] = useState(false);
  const actionLock = useRef(false);
  const autoLocated = useRef(false);
  const locationVersion = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!services || demo || autoLocated.current) return;
    autoLocated.current = true;
    actionLock.current = true; setBusy(true);
    const version = ++locationVersion.current;
    void currentLocation().then(position => {
      if (mounted.current && version === locationVersion.current) { setLatitude(String(position.latitude)); setLongitude(String(position.longitude)); setConfirmed(false); setLocationError(''); }
    }).catch(e => {
      if (mounted.current && version === locationVersion.current) setLocationError(e instanceof Error ? e.message : 'Localização indisponível. Tente novamente.');
    }).finally(() => {
      if (mounted.current && version === locationVersion.current) { actionLock.current = false; setBusy(false); }
    });
  }, [services, demo, currentLocation]);
  const readOnly = busy || locked;
  const categoryOptions = demo ? categoryIds.map(id => ({ id, label: categoryLabels[id] })) : categories;
  async function capture() {
    if (actionLock.current) return;
    actionLock.current = true; setMessage(''); setBusy(true);
    try { if (!services) throw new Error('Câmera nativa não instalada nesta demonstração. Nenhuma foto foi capturada.'); const captured = await services.capturePhoto();
      setPhoto(captured); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Câmera indisponível ou permissão negada. Verifique as permissões nas configurações Android.'); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function locate() {
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true); setMessage(''); setLocationError('');
    try { if (!services) throw new Error('GPS indisponível nesta demonstração.'); const position = await currentLocation(true); setLatitude(String(position.latitude)); setLongitude(String(position.longitude)); setConfirmed(false); setLocationError(''); }
    catch (e) { const detail = e instanceof Error ? e.message : 'Localização indisponível ou permissão negada.'; setLocationError(detail); setMessage(detail); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function publish() {
    if (actionLock.current) return;
    if (!services || !entered || !attempt) { setMessage('Publicação requer login e serviços reais conectados. Nenhuma ocorrência foi enviada.'); return; }
    if (!locked && !categories.length) {
      setMessage('As categorias oficiais estão indisponíveis. Use Recarregar categorias e tente novamente.');
      return;
    }
    const location = validateCoordinates(latitude, longitude);
    if (title.trim().length < 3 || title.trim().length > 120 || !category || description.trim().length < 10 || !photo || !location || !confirmed) {
      setMessage('Informe um nome de 3 a 120 caracteres, escolha a categoria, escreva pelo menos 10 caracteres, capture uma foto e confirme coordenadas válidas para o local do relato.'); return;
    }
    actionLock.current = true; setBusy(true); setMessage('');
    try {
      await attempt.submit({ photoUri: photo, title, description, categoryId: category, location });
      setMessage('Ocorrência publicada com sucesso. Obrigado por colaborar!'); setPhoto(null); setTitle(''); setDescription(''); setCategory(null); setConfirmed(false); setLocked(false); reportPublished();
    } catch (e) { const detail = e instanceof Error ? e.message : 'Falha ao publicar.'; setLocked(attempt.awaitingResult); if (detail.toLowerCase().includes('gps') || detail.toLowerCase().includes('localização') || detail.toLowerCase().includes('permissão')) setLocationError(detail); setMessage(`${detail}${attempt.awaitingResult ? ' Tente novamente para confirmar o mesmo envio. Os campos foram preservados.' : ''}`); }
    finally { actionLock.current = false; setBusy(false); }
  }
  return <Screen><Text style={ui.title}>Publicar ocorrência</Text>{demo && <DemoBanner />}<View style={ui.card}>
    <Text style={ui.label}>1. Nome da ocorrência</Text><TextInput accessibilityLabel="Nome da ocorrência" editable={!readOnly} maxLength={120} value={title} onChangeText={setTitle} placeholder="Exemplo: Árvore caída na avenida" placeholderTextColor={colors.muted} style={ui.input} />
    <Text style={ui.label}>2. Fotografia do local</Text><Button title={photo ? 'Refazer fotografia' : 'Abrir câmera'} disabled={readOnly} onPress={() => void capture()} secondary />
    {photo && <Image source={{ uri: photo }} accessibilityLabel="Prévia da foto capturada" style={ui.photo} />}
    <Text style={ui.label}>3. Categoria</Text><View style={ui.row}>{categoryOptions.map(({ id, label }) => <Button key={id} title={label} disabled={readOnly} selected={category === id} secondary={category !== id} onPress={() => setCategory(id)} />)}</View>
    <Text style={ui.label}>4. Descrição</Text><TextInput accessibilityLabel="Descrição da ocorrência" editable={!readOnly} multiline maxLength={2000} value={description} onChangeText={setDescription} placeholder="O que aconteceu? Inclua um ponto de referência." placeholderTextColor={colors.muted} selectionColor={colors.accent} style={[ui.input, { minHeight: 130, textAlignVertical: 'top' }]} />
    <Text style={ui.label}>5. Localização do relato</Text><Text style={ui.body}>{latitude && longitude ? 'GPS obtido. Confirme o local do relato antes de publicar.' : 'Obtendo localização atual…'}</Text>
    {!!locationError && <Text style={ui.notice} accessibilityLiveRegion="polite">{locationError}</Text>}
    {(locationError || (latitude && longitude)) && <Button title={locationError ? 'Tentar localização novamente' : 'Atualizar localização'} secondary disabled={readOnly} onPress={() => void locate()} />}
    {locationError.includes('bloqueada') && <Button title="Abrir configurações Android" secondary onPress={() => { void Linking.openSettings().catch(() => setLocationError('Abra as configurações do Android manualmente.')); }} />}
    <Button title={confirmed ? 'Local do relato confirmado ✓' : 'Confirmar que este é o local do relato'} selected={confirmed} secondary={!confirmed} disabled={readOnly} onPress={() => setConfirmed(!confirmed)} />
    {!categories.length && <Text style={ui.notice}>Categorias oficiais indisponíveis. Verifique a conexão e tente novamente.</Text>}
    <Button title={locked ? 'Confirmar envio anterior' : 'Publicar'} disabled={demo || (!locked && (!latitude || !longitude))} loading={busy} onPress={() => void publish()} />{!!catalogError && <Text style={ui.notice}>{catalogError}</Text>}{!demo && (!categories.length || catalogError) && <Button title="Recarregar categorias" secondary disabled={busy} onPress={() => { setMessage(''); void refreshCatalog(); }} />}{!!message && <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
  </View></Screen>;
}
