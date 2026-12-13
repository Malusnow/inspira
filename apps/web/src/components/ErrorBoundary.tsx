import { Component, type ReactNode } from "react"
import { Alert, Button } from "tdesign-react"

export interface ErrorBoundaryProps {
  children: ReactNode
  title: string
  onClose?: () => void
}

interface ErrorBoundaryState {
  error: string | null
}

/** Reusable error fallback. Retry remounts the failed subtree. */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      error: error instanceof Error ? error.message : "加载失败，请重试。"
    }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <section
        role="alert"
        className="m-6 flex flex-col items-start gap-4 rounded-lg border border-danger-soft bg-surface p-6 text-ink">
        <p className="text-base font-medium">{this.props.title}</p>
        <Alert theme="error" message={this.state.error} />
        <div className="flex gap-3">
          <Button onClick={() => this.setState({ error: null })}>重试</Button>
          {this.props.onClose ? (
            <Button variant="outline" onClick={this.props.onClose}>
              关闭
            </Button>
          ) : null}
        </div>
      </section>
    )
  }
}
