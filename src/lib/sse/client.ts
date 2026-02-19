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
const MAX_RECONNECT_ATTEMPTS = 15;
const KEEPALIVE_TIMEOUT_MS = 75_000;

export class SSEClient {
  private eventSource: EventSource | null = null;
  private listeners = new Map<
    SSEEventType,
    Set<SSEEventHandler<SSEEventType>>
  >();
  private reconnectAttempt = 0;
  private reconnectTimeout: ReturnType<typeof setTimeout> | undefined;
  private keepaliveTimer: ReturnType<typeof setTimeout> | undefined;
  private visibilityHandler: (() => void) | null = null;
  private config: SSEClientConfig;
  private disposed = false;
  private hasConnectedBefore = false;
  private maxReconnectsExceeded = false;

  constructor(config: SSEClientConfig) {
    this.config = config;
  }

  get isConnected(): boolean {
    return this.eventSource?.readyState === EventSource.OPEN;
  }

  get status(): SSEConnectionStatus {
    if (this.disposed) return 'disconnected';
    if (this.eventSource?.readyState === EventSource.OPEN) return 'connected';
    if (this.maxReconnectsExceeded) return 'failed';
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
      this.maxReconnectsExceeded = false;
      this.hasConnectedBefore = true;
      this.config.onStatusChange?.('connected');
      clearTimeout(this.reconnectTimeout);
      this.startKeepaliveTimer();
    };

    eventSource.onerror = () => {
      if (this.disposed) {
        eventSource.close();

        return;
      }
      this.clearKeepaliveTimer();
      this.config.onStatusChange?.('reconnecting');
      eventSource.close();
      this.eventSource = null;
      this.scheduleReconnect();
    };

    eventSource.addEventListener('keepalive', () => {
      this.resetKeepaliveTimer();
    });

    for (const eventType of this.listeners.keys()) {
      this.attachListenerToSource(eventSource, eventType);
    }

    this.eventSource = eventSource;
    this.registerVisibilityHandler();
  }

  disconnect(): void {
    this.disposed = true;
    clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = undefined;
    this.clearKeepaliveTimer();
    this.unregisterVisibilityHandler();
    this.eventSource?.close();
    this.eventSource = null;
    this.listeners.clear();
    this.config.onStatusChange?.('disconnected');
  }

  reconnect(): void {
    if (this.disposed) return;
    this.maxReconnectsExceeded = false;
    this.reconnectAttempt = 0;
    clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = undefined;
    this.connect();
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
    this.resetKeepaliveTimer();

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

    if (this.reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
      this.maxReconnectsExceeded = true;
      this.config.onStatusChange?.('failed');

      return;
    }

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

  private startKeepaliveTimer(): void {
    this.clearKeepaliveTimer();
    this.keepaliveTimer = setTimeout(() => {
      this.keepaliveTimer = undefined;
      if (this.disposed) return;
      if (!this.eventSource) return;
      this.eventSource.close();
      this.eventSource = null;
      this.config.onStatusChange?.('reconnecting');
      this.scheduleReconnect();
    }, KEEPALIVE_TIMEOUT_MS);
  }

  private resetKeepaliveTimer(): void {
    if (this.keepaliveTimer) {
      this.startKeepaliveTimer();
    }
  }

  private clearKeepaliveTimer(): void {
    clearTimeout(this.keepaliveTimer);
    this.keepaliveTimer = undefined;
  }

  private registerVisibilityHandler(): void {
    if (typeof document === 'undefined') return;
    this.unregisterVisibilityHandler();

    this.visibilityHandler = () => {
      if (document.visibilityState !== 'visible') return;
      if (this.disposed) return;
      if (this.eventSource?.readyState === EventSource.OPEN) return;

      this.maxReconnectsExceeded = false;
      this.reconnectAttempt = 0;
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = undefined;
      this.connect();
    };

    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private unregisterVisibilityHandler(): void {
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }
}
