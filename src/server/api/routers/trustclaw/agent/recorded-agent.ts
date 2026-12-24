import { ToolLoopAgent } from "ai";
import type { ToolLoopAgentSettings } from "ai";
import type { RunRecorder } from "./run-recorder";

type GenerateParameters = Parameters<ToolLoopAgent["generate"]>[0];
type StreamParameters = Parameters<ToolLoopAgent["stream"]>[0];

/** An agent whose run is recorded however it ends, whoever calls it. */
export class RecordedAgent extends ToolLoopAgent {
  constructor(
    settings: ToolLoopAgentSettings,
    private readonly recorder: RunRecorder,
  ) {
    super(settings);
  }

  override async generate(options: GenerateParameters) {
    this.recorder.begin(options.abortSignal);
    try {
      return await super.generate(options);
    } catch (error) {
      await this.recorder.interrupt();
      throw error;
    }
  }

  override async stream(options: StreamParameters) {
    this.recorder.begin(options.abortSignal);
    try {
      return await super.stream({
        ...options,
        experimental_transform: [
          this.recorder.observe(),
          ...[options.experimental_transform ?? []].flat(),
        ],
      });
    } catch (error) {
      await this.recorder.interrupt();
      throw error;
    }
  }
}
