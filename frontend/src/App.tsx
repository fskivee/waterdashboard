import { HashRouter, Route, Routes } from 'react-router'
import SiteFooter from './components/SiteFooter'
import { useIndex } from './data/client'
import OverviewPage from './pages/OverviewPage'

export default function App() {
  const state = useIndex()

  return (
    <div className="app">
      <header className="site-header">
        <h1>Eaux souterraines en Wallonie</h1>
      </header>
      {state.kind === 'loading' && <p className="status-message">Chargement des données…</p>}
      {state.kind === 'error' && (
        <p className="status-message" role="alert">
          Impossible de charger les données du tableau de bord.
        </p>
      )}
      {state.kind === 'ready' && (
        <>
          <HashRouter>
            <Routes>
              <Route path="/" element={<OverviewPage index={state.index} />} />
            </Routes>
          </HashRouter>
          <SiteFooter attributions={state.index.attributions} />
        </>
      )}
    </div>
  )
}
