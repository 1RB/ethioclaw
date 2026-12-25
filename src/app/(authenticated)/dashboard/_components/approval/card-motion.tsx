import { Component, createRef, type ReactNode } from "react";
import {
  finishCardMove,
  startCardMove,
} from "../conversation/thread/card-move";

interface CardMotionProps {
  shape: string;
  isAnswer: boolean;
  children: ReactNode;
}

/**
 * Whenever its `shape` is another one, the card moves to its new height, together
 * with everything above it. A class, as React tells only those when the page is
 * about to change.
 */
export class CardMotion extends Component<CardMotionProps> {
  private readonly shell = createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate({ shape }: CardMotionProps): null {
    const { current } = this.shell;
    if (current && shape !== this.props.shape) {
      startCardMove(current, this.props.isAnswer);
      // After everything else that changes in the same go, and before the paint
      queueMicrotask(finishCardMove);
    }
    return null;
  }

  componentDidUpdate(): void {
    // React asks for it beside `getSnapshotBeforeUpdate`
  }

  render() {
    return (
      <div ref={this.shell} data-card-shell="" className="relative isolate">
        {this.props.children}
      </div>
    );
  }
}
