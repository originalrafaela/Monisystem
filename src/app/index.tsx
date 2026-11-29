import { useState } from 'react';
import { Text, View } from 'react-native';
import { LoginArtwork } from '../components/LoginArtwork';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { ui } from '../components/theme';
export default function HomeScreen() {
  const { services, entered, enter, demo, loading, configurationError } = useMobile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function login() {
    if (!services) { setError('Login Google indisponível: configuração nativa e OAuth pendentes. Verifique a configuração do development build Android.'); return; }
    setBusy(true); setError('');
    try { const result = await services.auth.signInWithGoogle(); if (!result.ok) throw new Error(result.error.message); enter(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível entrar. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <Screen compact><View style={{ gap: 8 }}><LoginArtwork /><Text style={[ui.body, { textAlign: 'center' }]}>Sua cidade, nosso cuidado.</Text></View>{demo && <DemoBanner />}
    <View style={ui.card}>
    <Button title="Entrar com Google" disabled={loading || !services} loading={busy || loading} onPress={() => void login()} />
    {loading && <Text accessibilityLiveRegion="polite" style={ui.caption}>Verificando sua sessão…</Text>}
    {busy && <Text accessibilityLiveRegion="polite" style={ui.caption}>Entrando com Google…</Text>}
    <Text style={ui.caption}>Acompanhe trânsito, alagamentos e infraestrutura. Compartilhe relatos para ajudar quem está por perto.</Text>
    {demo && <Button title={entered ? 'Continuar demonstração' : 'Explorar demonstração'} secondary onPress={enter} />}
    {!!configurationError && <Text accessibilityLiveRegion="polite" style={ui.notice}>{configurationError}</Text>}
    {!!error && <Text accessibilityLiveRegion="polite" style={ui.notice}>{error}</Text>}</View></Screen>;
}
