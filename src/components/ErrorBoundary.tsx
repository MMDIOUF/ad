import React from "react";
import { Button } from "@/components/ui/button";

type Props = { children: React.ReactNode };

type State = { hasError: boolean; error?: unknown };

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught:", error, info);
    (window as unknown as { __lastRouteError?: unknown }).__lastRouteError = {
      error: String(error),
      info,
    };
  }

  render() {
    if (this.state.hasError) {
      const message =
        this.state.error instanceof Error
          ? this.state.error.message
          : String(this.state.error ?? "Erreur inconnue");
      return (
        <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col justify-center gap-4 p-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-card">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Une erreur est survenue
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              L&apos;interface n&apos;a pas pu s&apos;afficher correctement. Vous pouvez recharger la page ou
              retourner à l&apos;accueil.
            </p>
            <pre className="mt-4 max-h-40 overflow-auto rounded-md bg-muted p-3 text-xs text-muted-foreground">
              {message}
            </pre>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => window.history.back()}>
                Retour
              </Button>
              <Button type="button" onClick={() => window.location.assign("/")}>
                Recharger l&apos;accueil
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
