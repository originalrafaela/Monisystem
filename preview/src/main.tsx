import { createRoot } from 'react-dom/client';
import { MobileProvider, useMobile } from './components/MobileProvider';
import { useRoute, router } from './adapters/router';
import Login from './app/index';
import Feed from './app/ocorrencias';
import Publish from './app/publicar';
import Details from './app/detalhes';
import Profile from './app/perfil';
import History from './app/historico';
import Preferences from './app/preferencias';
import './preview.css';
const routes = [{ path: '/', label: 'Login', screen: Login }, { path: '/ocorrencias', label: 'Feed', screen: Feed }, { path: '/publicar', label: 'Publicação', screen: Publish }, { path: '/detalhes?id=demo-1', label: 'Detalhes', screen: Details }, { path: '/perfil', label: 'Perfil', screen: Profile }, { path: '/historico', label: 'Histórico', screen: History }, { path: '/preferencias', label: 'Preferências', screen: Preferences }];
function App() {
 const route = useRoute();
 const { entered } = useMobile();
 const Screen = routes.find(item => item.path.split('?')[0] === route.split('?')[0])?.screen ?? Login;
 return <><div className="preview-notice">PRÉVIA LOCAL · Dados fictícios · Nenhuma informação é enviada</div><div className="app-shell"><header>{route.split('?')[0] !== '/' && <button className="wordmark" onClick={() => router.navigate('/ocorrencias')}>MoniSystem</button>}{entered && <nav aria-label="Navegação principal">{[{label:'Perfil',path:'/perfil'},{label:'Histórico',path:'/historico'},{label:'Preferências',path:'/preferencias'}].map(item => <button key={item.path} aria-current={route.split('?')[0] === item.path ? 'page' : undefined} onClick={() => router.navigate(item.path)}>{item.label}</button>)}</nav>}</header><main>{route.split('?')[0] !== '/ocorrencias' && route !== '/' && <div className="back-link"><button onClick={() => router.navigate('/ocorrencias')}>← Voltar ao feed</button></div>}<Screen key={route}/></main><footer>Prévia visual · Período de 14 dias · Câmera, GPS e login simulados.</footer></div></>;
}
createRoot(document.getElementById('root')!).render(<MobileProvider><App/></MobileProvider>);
