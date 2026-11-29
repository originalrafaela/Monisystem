import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';
import type { CategoryId } from '../domain/entities';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { categoryIds, categoryLabels } from '../components/demo-data';
import { PublicationAttempt, validateCoordinates } from '../components/publication';
import { colors, ui } from '../components/theme';
export default function PublishScreen() {
  const { services, demo, entered, categories, reportPublished } = useMobile();
  const [name, setName] = useState('');
  const [gps, setGps] = useState<'asking' | 'granted' | 'denied'>('asking');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const attempt = useMemo(() => services ? new PublicationAttempt(services.photos, services.reports) : null, [services]);
  const [locked, setLocked] = useState(false);
  const actionLock = useRef(false);
  const readOnly = busy || locked;
  useEffect(() => { setLatitude(''); setLongitude(''); setConfirmed(false); }, []);
  async function allowGps() { setGps('granted'); await locate(); setConfirmed(true); }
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
    actionLock.current = true; setBusy(true); setMessage('');
    try { if (!services) throw new Error('GPS indisponível nesta demonstração. Informe manualmente as coordenadas do local do relato.'); const position = await services.currentLocation(); setLatitude(String(position.latitude)); setLongitude(String(position.longitude)); setConfirmed(false); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Localização indisponível ou permissão negada. Informe as coordenadas manualmente.'); }
    finally { actionLock.current = false; setBusy(false); }
  }
  async function publish() {
    if (actionLock.current) return;
    const location = validateCoordinates(latitude, longitude);
    if (!name.trim() || gps !== 'granted' || !category || description.trim().length < 10 || !photo || !location || !confirmed) {
      setMessage('Informe o nome, escolha a categoria, escreva pelo menos 10 caracteres, use uma imagem e permita a localização.'); return;
    }
    if (!services || !entered || !attempt) { setMessage('Faça o login simulado antes de publicar nesta prévia.'); return; }
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true); setMessage('');
    try {
      await attempt.submit({ name: name.trim(), photoUri: photo, description, categoryId: category, location });
      setMessage('Publicação simulada nesta sessão. Nenhum dado foi enviado.'); setGps('asking'); setName(''); setPhoto(null); setDescription(''); setCategory(null); setLatitude(''); setLongitude(''); setConfirmed(false); setLocked(false); reportPublished();
    } catch (e) { setLocked(attempt.awaitingResult); setMessage(`${e instanceof Error ? e.message : 'Falha ao publicar.'}${attempt.awaitingResult ? ' Tente novamente para confirmar o mesmo envio. Os campos foram preservados.' : ''}`); }
    finally { actionLock.current = false; setBusy(false); }
  }
  return <Screen><Text style={ui.title}>Publicar ocorrência</Text>{demo && <DemoBanner />}<View style={ui.card}>
    <Text style={ui.label}>Nome da ocorrência</Text><TextInput accessibilityLabel="Nome da ocorrência" editable={!readOnly} value={name} onChangeText={setName} maxLength={120} placeholder="Ex.: Alagamento na praça central" style={ui.input} />
    <Text style={ui.label}>Fotografia</Text><Button title={photo ? 'Trocar imagem fictícia' : 'Usar imagem fictícia'} disabled={readOnly} onPress={() => void capture()} secondary />
    {photo && <Image source={{ uri: photo }} accessibilityLabel="Prévia da foto capturada" style={{ width: '100%', height: 220, borderRadius: 12 }} />}
    <Text style={ui.label}>2. Categoria</Text><View style={ui.row}>{categoryOptions.map(({ id, label }) => <Button key={id} title={label} disabled={readOnly} selected={category === id} secondary={category !== id} onPress={() => setCategory(id)} />)}</View>
    <Text style={ui.label}>3. Descrição</Text><TextInput accessibilityLabel="Descrição da ocorrência" editable={!readOnly} multiline maxLength={2000} value={description} onChangeText={setDescription} placeholder="O que aconteceu? Inclua um ponto de referência." placeholderTextColor={colors.muted} selectionColor={colors.accent} style={[ui.input, { minHeight: 130, textAlignVertical: 'top' }]} />
    <Text style={ui.label}>Localização GPS</Text>
    {gps === 'asking' && <View style={ui.card}><Text style={ui.body}>Permitir que o MoniSystem obtenha a localização deste relato?</Text><Text style={ui.caption}>Permissão simulada. O navegador não acessa seu GPS.</Text><View style={ui.row}><Button title="Permitir localização" onPress={() => void allowGps()} /><Button title="Agora não" secondary onPress={() => setGps('denied')} /></View></View>}
    {gps === 'granted' && <Text style={ui.notice}>Localização obtida automaticamente (simulada): {latitude}, {longitude}</Text>}
    {gps === 'denied' && <><Text accessibilityLiveRegion="polite" style={ui.notice}>Permita a localização para publicar uma ocorrência.</Text><Button title="Tentar localização novamente" secondary onPress={() => setGps('asking')} /></>}
    <Button title={locked ? 'Confirmar envio anterior' : 'Publicar'} disabled={demo || !categories.length || gps !== 'granted'} loading={busy} onPress={() => void publish()} />{!!message && <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
  </View></Screen>;
}
