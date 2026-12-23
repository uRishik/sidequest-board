import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Trouble } from './Trouble'

/** Last line of defence: a bug shows a way forward instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex h-dvh">
        <Trouble
          title="Something broke on this page"
          detail="Your tasks are safe on the server. Reload to pick up where you left off."
          onRetry={() => window.location.reload()}
        />
      </div>
    )
  }
}
