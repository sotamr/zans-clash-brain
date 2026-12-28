import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Unexpected rendering error' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Clash Royale Helper Error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <AlertTriangle size={36} className="text-red" />
          <h2>Something went wrong</h2>
          <p>{this.state.errorMessage}</p>
          <button type="button" className="btn btn-primary" onClick={this.handleReset}>
            <RotateCcw size={16} />
            Recover Interface
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
