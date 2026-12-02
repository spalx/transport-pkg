import { IAppPkg, AppRunPriority } from '@spalx/app-life-cycle-pkg';
import { BadRequestError, throwErrorForStatus } from '@spalx/rest-pkg';

import { TransportAdapterName } from '../types/transport';
import TransportAdapter from '../transport-adapter';
import { CorrelatedMessage } from '../correlated-message';

class TransportService implements IAppPkg {
  private transports: Record<TransportAdapterName, TransportAdapter & IAppPkg> = {} as Record<TransportAdapterName, TransportAdapter & IAppPkg>;
  private broadcastableActions: string[] = [];
  private subscribedBroadcastableActions: Record<string, (req: CorrelatedMessage) => Promise<void>> = {};
  private actionHandlers: Record<string, (req: CorrelatedMessage) => Promise<object>> = {};
  private actionCallers: Record<string, string[]> = {};

  getName(): string {
    return 'transport';
  }

  getPriority(): number {
    return AppRunPriority.Highest;
  }

  registerTransport(transportName: TransportAdapterName, transport: TransportAdapter & IAppPkg): void {
    this.transports[transportName] = transport;
  }

  setActionsToBroadcast(broadcastableActions: string[]): void {
    this.broadcastableActions.push(...broadcastableActions);
  }

  getBroadcastableActions(): string[] {
    return this.broadcastableActions;
  }

  subscribeToBroadcastableAction(action: string, callback: (req: CorrelatedMessage) => Promise<void>): void {
    this.subscribedBroadcastableActions[action] = callback;
  }

  getSubscribedBroadcastableActions(): Record<string, (req: CorrelatedMessage) => Promise<void>> {
    return this.subscribedBroadcastableActions;
  }

  // callers names the services allowed to send this action; a transport that checks callers refuses the rest.
  setActionHandler(action: string, handler: (req: CorrelatedMessage) => Promise<object>, callers?: string[]): void {
    this.actionHandlers[action] = handler;
    if (callers) {
      this.actionCallers[action] = [...callers];
    } else {
      delete this.actionCallers[action];
    }
  }

  getActionCallers(action: string): string[] | undefined {
    return Object.hasOwn(this.actionCallers, action) ? this.actionCallers[action] : undefined;
  }

  getActionHandlers(): Record<string, (req: CorrelatedMessage) => Promise<object>> {
    return this.actionHandlers;
  }

  async send(req: CorrelatedMessage, options: Record<string, unknown>): Promise<CorrelatedMessage> {
    const transport: TransportAdapter & IAppPkg = this.getTransportByName(req.transport);
    const response: CorrelatedMessage = await transport.send(req, options);

    if (response.isError()) {
      throwErrorForStatus(response.code, response.message);
    }

    return response;
  }

  async broadcast(req: CorrelatedMessage): Promise<void> {
    if (!this.broadcastableActions.includes(req.action)) {
      throw new BadRequestError(`Invalid action provided: ${req.action}`);
    }

    const transport: TransportAdapter & IAppPkg = this.getTransportByName(req.transport);
    await transport.broadcast(req);
  }

  private getTransportByName(transportName: string): TransportAdapter & IAppPkg {
    if (!transportName || !(transportName in TransportAdapterName)) {
      throw new BadRequestError(`Invalid transport name`);
    }
    const transport: TransportAdapter & IAppPkg | undefined = this.transports[transportName as TransportAdapterName];
    if (!transport) {
      throw new BadRequestError(`${transportName} transport not registered`);
    }

    return transport;
  }
}

export default new TransportService();
