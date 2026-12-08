import { WorkerUrlNotDefinedError } from "./errors";

export class WorkerPool<TData, TResult> {
  private worker: Worker;
  private queue: Array<{
    data: TData;
    transfer?: Transferable[];
    resolve: (value: TResult) => void;
    reject: (reason?: unknown) => void;
  }> = [];
  private activeTask: {
    resolve: (value: TResult) => void;
    reject: (reason?: unknown) => void;
  } | null = null;

  private constructor(worker: Worker) {
    this.worker = worker;
    this.worker.onmessage = (event: MessageEvent<TResult>) => {
      const task = this.activeTask;
      this.activeTask = null;
      task?.resolve(event.data);
      this.drain();
    };
    this.worker.onerror = (error) => {
      const task = this.activeTask;
      this.activeTask = null;
      task?.reject(error);
      this.drain();
    };
  }

  static create<TData, TResult>(
    workerUrl: URL | string | undefined,
  ): WorkerPool<TData, TResult> {
    if (!workerUrl) {
      throw new WorkerUrlNotDefinedError("Worker URL is not defined");
    }
    const worker = new Worker(workerUrl, { type: "module" });
    return new WorkerPool<TData, TResult>(worker);
  }

  private drain() {
    if (this.activeTask || this.queue.length === 0) {
      return;
    }
    const next = this.queue.shift()!;
    this.activeTask = {
      resolve: next.resolve,
      reject: next.reject,
    };
    if (next.transfer && next.transfer.length > 0) {
      this.worker.postMessage(next.data, next.transfer);
    } else {
      this.worker.postMessage(next.data);
    }
  }

  postMessage(
    data: TData,
    options?: { transfer?: Transferable[] },
  ): Promise<TResult> {
    return new Promise<TResult>((resolve, reject) => {
      this.queue.push({
        data,
        transfer: options?.transfer,
        resolve,
        reject,
      });
      this.drain();
    });
  }

  terminate() {
    this.worker.terminate();
  }
}
