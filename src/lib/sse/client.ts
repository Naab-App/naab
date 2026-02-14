import type {
  SSEConnectionStatus,
  SSEEventHandler,
  SSEEventType
} from '@/lib/sse/types';

interface SSEClientConfig {
  url: string;
  withCredentials?: boolean;
  onStatusChange?: (status: SSEConnectionStatus) => void;
}

const INITIAL_RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30000;
const BACKOFF_MULTIPLIER = 2;

export class SSEClient {
  private eventSource: EventSource | null = null;
  private listeners = new Map<
    SSEEventType,
    Set<SSEEventHandler<SSEEventType>>
  >();
  private reconnectAttempt = 0;
  private reconnectTimeout: ReturnType<typeof setTimeout> | undefined;
  private config: SSEClientConfig;
  private disposed = false;
  private hasConnectedBefore = false;

  constructor(config: SSEClientConfig) {
    this.config = config;
  }

  get isConnected(): boolean {
    return this.eventSource?.readyState === EventSource.OPEN;
  }

  get status(): SSEConnectionStatus {
    if (this.disposed) return 'disconnected';
    if (this.eventSource?.readyState === EventSource.OPEN) return 'connected';
    if (this.reconnectTimeout) return 'reconnecting';
    if (this.eventSource?.readyState === EventSource.CONNECTING)
      return 'connecting';

    return 'disconnected';
  }

  connect(): void {
    if (this.disposed) return;
    if (this.eventSource?.readyState === EventSource.OPEN) return;

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    this.config.onStatusChange?.(
      this.hasConnectedBefore ? 'reconnecting' : 'connecting'
    );

    const eventSource = new EventSource(this.config.url, {
      withCredentials: this.config.withCredentials ?? true
    });

    eventSource.onopen = () => {
      if (this.disposed) {
        eventSource.close();

        return;
      }
      this.reconnectAttempt = 0;
      this.hasConnectedBefore = true;
      this.config.onStatusChange?.('connected');
      clearTimeout(this.reconnectTimeout);
    };

    eventSource.onerror = () => {
      if (this.disposed) {
        eventSource.close();

        return;
      }
      this.config.onStatusChange?.('reconnecting');
      eventSource.close();
      this.eventSource = null;
      this.scheduleReconnect();
    };

    for (const eventType of this.listeners.keys()) {
      this.attachListenerToSource(eventSource, eventType);
    }

    this.eventSource = eventSource;
  }

  disconnect(): void {
    this.disposed = true;
    clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = undefined;
    this.eventSource?.close();
    this.eventSource = null;
    this.listeners.clear();
    this.config.onStatusChange?.('disconnected');
  }

  on<T extends SSEEventType>(
    event: T,
    handler: SSEEventHandler<T>
  ): () => void {
    const isNewEventType = !this.listeners.has(event);

    const handlers =
      this.listeners.get(event) || new Set<SSEEventHandler<SSEEventType>>();
    handlers.add(handler as SSEEventHandler<SSEEventType>);
    this.listeners.set(event, handlers);

    if (isNewEventType && this.eventSource) {
      this.attachListenerToSource(this.eventSource, event);
    }

    return () => {
      handlers.delete(handler as SSEEventHandler<SSEEventType>);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  private attachListenerToSource(
    source: EventSource,
    eventType: SSEEventType
  ): void {
    source.addEventListener(eventType, ((event: MessageEvent) => {
      this.dispatchEvent(eventType, event);
    }) as EventListener);
  }

  private dispatchEvent(eventType: SSEEventType, event: MessageEvent): void {
    if (this.disposed) return;

    const handlers = this.listeners.get(eventType);
    if (!handlers?.size) return;

    let data: unknown;
    try {
      data = JSON.parse(event.data as string);
    } catch {
      return;
    }

    for (const handler of handlers) {
      try {
        (handler as (data: unknown) => void)(data);
      } catch {
        void 0;
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed) return;
    if (this.reconnectTimeout) return;

    const delay = Math.min(
      INITIAL_RECONNECT_DELAY_MS * BACKOFF_MULTIPLIER ** this.reconnectAttempt,
      MAX_RECONNECT_DELAY_MS
    );

    this.reconnectAttempt++;

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = undefined;
      this.connect();
    }, delay);
  }
}
