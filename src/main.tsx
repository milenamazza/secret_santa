import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import './styles.css'

class ErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <main className="fatal">
          <h1>Un piccolo imprevisto al villaggio</h1>
          <p>Ricarica la pagina per riprovare. I dati salvati restano al loro posto.</p>
          <button className="button primary" onClick={() => location.reload()}>
            Ricarica
          </button>
        </main>
      )
    return this.props.children
  }
}
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
window.dispatchEvent(new Event('elfi:ready'))
