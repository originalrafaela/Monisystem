import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { useMobile } from '../components/MobileProvider';
import { reports } from '../fixtures';
import { selectOwnPublications } from '../own-publications';
import { ui } from '../components/theme';
export default function Profile() {
 const { currentProfile, selectPreviewAccount, entered, leave } = useMobile();
 const items = entered ? selectOwnPublications(reports, currentProfile.id) : [];
 return <Screen><Text style={ui.title}>Meu perfil</Text><View style={ui.card}><Text style={ui.heading}>{entered ? currentProfile.nickname : 'Entre para ver seu perfil'}</Text><Text style={ui.caption}>Conta fictícia · nenhuma conta real conectada</Text><Button title={entered ? 'Sair da conta' : 'Ir para login'} secondary onPress={() => { leave(); router.replace('/'); }} /></View>
 <Text style={ui.heading}>Minhas publicações</Text><Text style={ui.caption}>Últimos 14 dias · da mais recente para a mais antiga</Text>
 {!items.length && <View style={ui.card}><Text style={ui.body}>{entered ? 'Você não publicou nenhuma ocorrência nos últimos 14 dias.' : 'Faça o login simulado para consultar suas publicações.'}</Text></View>}
 {items.map(report => <View key={report.id} style={ui.card}><Text style={ui.heading}>{report.name ?? 'Ocorrência'}</Text><Text style={ui.body}>{report.description}</Text><Text style={ui.caption}>{new Date(report.createdAt).toLocaleString('pt-BR')}</Text><Button title="Ver detalhes" secondary onPress={() => router.push({ pathname: '/detalhes', params: { id: report.incidentId, reportId: report.id } })} /></View>)}
 <View style={ui.card}><Text style={ui.label}>Cenários da prévia</Text><Text style={ui.caption}>Troque a conta fictícia para avaliar a lista e o estado vazio.</Text><View style={ui.row}><Button title="Conta com publicações" secondary onPress={() => selectPreviewAccount(false)} /><Button title="Conta sem publicações" secondary onPress={() => selectPreviewAccount(true)} /></View></View>
 </Screen>;
}
