import { WorkerUrlNotDefinedError } from "./errors";

type QueuedTask<TData, TResult> = {
  data: TData;
  options?: StructuredSerializeOptions;
  resolve: (value: TResult) => void;
  reject: (reason?: unknown) => void;
};

export class WorkerPool<TData = unknown, TResult = unknown> {
  private worker: Worker;
  private queue: QueuedTask<TData, TResult>[] = [];
  private activeTask: QueuedTask<TData, TResult> | null = null;

  private constructor(workerUrl: URL) {
    this.worker = new Worker(workerUrl, { type: "module" });
    this.worker.onmessage = (event: MessageEvent<TResult>) => {
      const task = this.activeTask;
      this.activeTask = null;
      if (task) {
        task.resolve(event.data);
      }
      this.drainQueue();
    };
    this.worker.onerror = (error) => {
      const task = this.activeTask;
      this.activeTask = null;
      if (task) {
        task.reject(error);
      }
      this.drainQueue();
    };
  }

  public static async create<TData = unknown, TResult = unknown>(
    workerUrl?: URL,
  ): Promise<WorkerPool<TData, TResult>> {
    if (!workerUrl) {
      throw new WorkerUrlNotDefinedError();
    }
    return new WorkerPool<TData, TResult>(workerUrl);
  }

  public postMessage(
    data: TData,
    options?: StructuredSerializeOptions,
  ): Promise<TResult> {
    return new Promise<TResult>((resolve, reject) => {
      this.queue.push({ data, options, resolve, reject });
      this.drainQueue();
    });
  }

  private drainQueue() {
    if (this.activeTask || this.queue.length === 0) {
      return;
    }

    const nextTask = this.queue.shift()!;
    this.activeTask = nextTask;

    try {
      if (nextTask.options) {
        this.worker.postMessage(nextTask.data, nextTask.options);
      } else {
        this.worker.postMessage(nextTask.data);
      }
    } catch (error) {
      this.activeTask = null;
      nextTask.reject(error);
      this.drainQueue();
    }
  }

  public terminate() {
    this.worker.terminate();
    const err = new Error("WorkerPool terminated");
    if (this.activeTask) {
      this.activeTask.reject(err);
      this.activeTask = null;
    }
    while (this.queue.length > 0) {
      this.queue.shift()!.reject(err);
    }
  }
}
