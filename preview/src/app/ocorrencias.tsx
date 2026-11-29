import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import type { CategoryId } from '../domain/entities';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { IncidentCard } from '../components/IncidentCard';
import { FeedbackState } from '../components/FeedbackState';
import { useMobile } from '../components/MobileProvider';
import { incidents } from '../fixtures';
import { colors, ui } from '../components/theme';
export default function Feed() {
 const { categories, revision } = useMobile();
 const [open, setOpen] = useState(false);
 const [draft, setDraft] = useState<CategoryId[]>([]);
 const [applied, setApplied] = useState<CategoryId[]>([]);
 const items = incidents.filter(item => !applied.length || applied.includes(item.categoryId));
 void revision;
 return <Screen><View style={[ui.row, { justifyContent: 'space-between' }]}>
 <Button title="Publicar ocorrência" onPress={() => router.push('/publicar')} />
 <Button title={applied.length ? `Filtros (${applied.length}) ▾` : 'Filtros ▾'} secondary selected={open} onPress={() => { setDraft(applied); setOpen(!open); }} />
 </View>
 {open && <View style={ui.card}><Text style={ui.heading}>Filtrar por categoria</Text><View style={ui.row}>{categories.map(item => <Button key={item.id} title={item.label} secondary={!draft.includes(item.id)} selected={draft.includes(item.id)} onPress={() => setDraft(previous => previous.includes(item.id) ? previous.filter(id => id !== item.id) : [...previous, item.id])} />)}</View><View style={ui.row}><Button title="Aplicar filtros" onPress={() => { setApplied(draft); setOpen(false); }} /><Button title="Limpar seleção" secondary onPress={() => setDraft([])} /><Button title="Cancelar" secondary onPress={() => setOpen(false)} /></View></View>}
 <View style={[ui.row, { justifyContent: 'space-between', alignItems: 'center' }]}><Text style={ui.heading}>Feed</Text><Text style={ui.caption}>{items.length} ocorrências · exemplos fictícios</Text></View>
 {!items.length && <FeedbackState status="empty" onRetry={() => setApplied([])} />}
 {items.map(item => <View key={item.id} style={{ borderLeftWidth: 3, borderLeftColor: item.state === 'active' ? colors.accent : colors.border, borderRadius: 16 }}><IncidentCard incident={item} /></View>)}
 </Screen>;
}
