import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import type { OwnAccount, PublicProfile, Report } from '../domain/entities';
import { Button } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { categoryLabels, demoProfile } from '../components/demo-data';
import { ReportPhoto } from '../components/ReportPhoto';
import { ui } from '../components/theme';
export default function ProfileScreen() {
  const { services, demo, entered, leave, revision, categories } = useMobile();
  const [profile, setProfile] = useState<PublicProfile | null>(demo ? demoProfile : null);
  const [account, setAccount] = useState<OwnAccount | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<readonly Report[]>([]);
  const [reportsBusy, setReportsBusy] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const cursor = useRef<string | null>(null);
  const generation = useRef(0);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    setProfile(demo ? demoProfile : null); setAccount(null); setMessage('');
    if (services && entered) void Promise.allSettled([services.profile.getOwnProfile(), services.profile.getOwnAccount()]).then(([ownProfile, ownAccount]) => {
      if (!active) return;
      if (ownProfile.status === 'fulfilled' && ownProfile.value.ok) setProfile(ownProfile.value.value);
      else setMessage('Não foi possível consultar o perfil.');
      if (ownAccount.status === 'fulfilled' && ownAccount.value.ok) setAccount(ownAccount.value.value);
      else setMessage('Não foi possível consultar todas as informações da conta.');
    });
    return () => { active = false; };
  }, [services, entered, demo, revision]);
  const loadReports = useCallback(async (append = false) => {
    if (!services || !entered || (append && (lock.current || !cursor.current))) return;
    const version = ++generation.current;
    lock.current = true; setReportsBusy(true); setReportsError('');
    if (!append) { cursor.current = null; setReports([]); setHasMore(false); }
    try {
      const result = await services.reports.getOwnReports({ cursor: append ? cursor.current : null, limit: 20 });
      if (version !== generation.current) return;
      if (!result.ok) throw new Error(result.error.message);
      setReports(previous => append ? Array.from(new Map([...previous, ...result.value.items].map(item => [item.id, item])).values()) : result.value.items);
      cursor.current = result.value.nextCursor; setHasMore(cursor.current !== null);
    } catch (e) { if (version === generation.current) setReportsError(e instanceof Error ? e.message : 'Não foi possível consultar suas publicações.'); }
    finally { if (version === generation.current) { lock.current = false; setReportsBusy(false); } }
  }, [services, entered]);
  useEffect(() => {
    const requestGeneration = generation; const requestLock = lock;
    setReports([]); cursor.current = null; setHasMore(false); setReportsError(''); setReportsBusy(false);
    void loadReports();
    return () => { requestGeneration.current++; requestLock.current = false; };
  }, [loadReports, revision]);
  async function logout() {
    setBusy(true);
    try { if (services) { const result = await services.auth.signOut(); if (!result.ok) throw new Error(result.error.message); } generation.current++; setReports([]); setProfile(null); setAccount(null); leave(); router.replace('/'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível sair.'); }
    finally { setBusy(false); }
  }
  return <Screen><Text style={ui.title}>Meu perfil</Text>{demo && <DemoBanner />}<View style={ui.card}>
    {profile?.photo && <ReportPhoto photo={profile.photo} />}
    <Text style={ui.heading}>{profile?.nickname ?? 'Consultando perfil…'}</Text>
    {account?.displayName && <Text style={ui.body}>{account.displayName}</Text>}
    {account?.email && <Text style={ui.body}>{account.email}</Text>}
    <Text style={ui.body}>{demo ? 'Perfil fictício · nenhuma conta conectada.' : account ? 'Conta autenticada com Google' : 'Perfil da comunidade'}</Text>
    <Button title="Preferências e regiões" onPress={() => router.push('/preferencias')} />
    <Button title="Histórico e indicadores" secondary onPress={() => router.push('/historico')} />
    <Button title={demo ? 'Sair da demonstração' : 'Sair da conta'} loading={busy} secondary onPress={() => void logout()} />
  </View><View style={ui.card}><Text style={ui.heading}>Minhas publicações</Text>
    <Text style={ui.body}>Todas as suas publicações dos últimos 15 dias, da mais recente para a mais antiga, em qualquer região.</Text>
    {demo ? <Text style={ui.body}>Você ainda não publicou. A demonstração não salva relatos.</Text> : <>
      <Button title="Atualizar minhas publicações" loading={reportsBusy} secondary onPress={() => void loadReports()} />
      {reportsBusy && <Text accessibilityLiveRegion="polite" style={ui.body}>Consultando suas publicações…</Text>}
      {!!reportsError && <Text accessibilityLiveRegion="polite" style={ui.body}>{reportsError}</Text>}
      {!reportsBusy && !reportsError && !reports.length && <Text style={ui.body}>Nenhuma publicação nos últimos 15 dias.</Text>}
      {reports.map(report => <View key={report.id} style={ui.insetCard}>
        <Text style={ui.heading}>{report.title ?? `Ocorrência de ${categories.find(item => item.id === report.categoryId)?.label ?? categoryLabels[report.categoryId]}`}</Text>
        <ReportPhoto photo={report.photo} /><Text style={ui.body}>{report.description}</Text>
        <Text style={ui.caption}>{new Date(report.createdAt).toLocaleString('pt-BR')}</Text>
        <Button title="Ver detalhes" secondary onPress={() => router.push({ pathname: '/detalhes', params: { id: report.incidentId, reportId: report.id } })} />
      </View>)}
      {hasMore && <Button title="Carregar mais publicações" loading={reportsBusy} secondary onPress={() => void loadReports(true)} />}
    </>}
  </View>{!!message && <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}</Screen>;
}
