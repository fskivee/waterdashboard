import { HashRouter, Route, Routes } from 'react-router'
import SiteFooter from './components/SiteFooter'
import { useIndex } from './data/client'
import GroundwaterBodyPage from './pages/GroundwaterBodyPage'
import NotFoundPage from './pages/NotFoundPage'
import OverviewPage from './pages/OverviewPage'
import StationPage from './pages/StationPage'
import { GROUNDWATER_BODY_ROUTE, STATION_ROUTE } from './routes'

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
              <Route path={GROUNDWATER_BODY_ROUTE} element={<GroundwaterBodyPage index={state.index} />} />
              <Route path={STATION_ROUTE} element={<StationPage index={state.index} />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </HashRouter>
          <SiteFooter attributions={state.index.attributions} />
        </>
      )}
    </div>
  )
}
