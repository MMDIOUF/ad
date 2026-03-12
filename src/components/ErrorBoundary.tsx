import React from 'react';

type Props = { children: React.ReactNode };

type State = { hasError: boolean; error?: any };

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, info: any) {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught:', error, info);
    (window as any).__lastRouteError = { error: String(error), info };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container mx-auto p-6">
          <h1 className="text-2xl font-bold mb-2">Une erreur est survenue</h1>
          <p className="text-muted-foreground mb-4">La page a rencontré une erreur. Vous pouvez revenir en arrière ou recharger.</p>
          <pre className="p-3 rounded bg-muted overflow-auto text-xs">
            {String(this.state.error ?? 'Erreur inconnue')}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
