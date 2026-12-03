import type { CorrelatedMessage } from '../correlated-message';

export enum TransportAdapterName {
  Kafka = 'Kafka',
  HTTP = 'HTTP',
}

// What the transport knows about a call beyond its message.
export interface ActionContext {
  // The service the transport verified as the sender; undefined when the transport verifies no caller.
  caller?: string;
}

// context is optional, so a handler that reads only the message stays valid, and a transport may call it without one.
export type ActionHandler = (req: CorrelatedMessage, context?: ActionContext) => Promise<object>;
