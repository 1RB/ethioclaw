"use client";

import { Component, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  /** For the default fallback. */
  message?: string;
  className?: string;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    void errorInfo;
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          className={cn(
            "flex flex-col items-start gap-3 py-4",
            this.props.className,
          )}
        >
          <p className="text-row text-pretty">
            {this.props.message ??
              "This part couldn't be shown. The rest still works."}
          </p>
          <Button
            variant="outline"
            size="fit"
            onClick={() => this.setState({ hasError: false })}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
