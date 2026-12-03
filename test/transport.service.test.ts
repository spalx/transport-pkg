import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CorrelatedMessage, transportService, type ActionContext, type ActionHandler } from '../dist/index.js';

const handler = async (): Promise<object> => ({});

describe('TransportService action callers', () => {
  it('stores the callers an action handler is registered with', () => {
    transportService.setActionHandler('things.create', handler, ['gateway', 'scheduler']);

    assert.deepEqual(transportService.getActionCallers('things.create'), ['gateway', 'scheduler']);
    assert.equal(transportService.getActionHandlers()['things.create'], handler);
  });

  it('keeps a copy, so changing the given list later changes nothing', () => {
    const callers = ['gateway'];
    transportService.setActionHandler('things.update', handler, callers);
    callers.push('intruder');

    assert.deepEqual(transportService.getActionCallers('things.update'), ['gateway']);
  });

  it('has no callers for an action registered without them', () => {
    transportService.setActionHandler('things.list', handler);

    assert.equal(transportService.getActionCallers('things.list'), undefined);
  });

  it('drops the callers when an action is registered again without them', () => {
    transportService.setActionHandler('things.delete', handler, ['gateway']);
    transportService.setActionHandler('things.delete', handler);

    assert.equal(transportService.getActionCallers('things.delete'), undefined);
  });

  it('has no callers for an action that has no handler', () => {
    assert.equal(transportService.getActionCallers('things.unknown'), undefined);
  });
});

describe('TransportService action handler context', () => {
  it('registers a handler that reads only the message, and calls it without a context', async () => {
    const oneArgument = async (req: CorrelatedMessage): Promise<object> => ({ action: req.action });
    transportService.setActionHandler('things.read', oneArgument, ['gateway']);

    const registered: ActionHandler = transportService.getActionHandlers()['things.read'];
    assert.equal(registered, oneArgument);
    assert.deepEqual(await registered(CorrelatedMessage.create('c', 'things.read', 'HTTP', {})), { action: 'things.read' });
  });

  it('registers a handler that also reads the context, and hands it the caller', async () => {
    const twoArguments = async (req: CorrelatedMessage, context?: ActionContext): Promise<object> => ({ caller: context?.caller });
    transportService.setActionHandler('things.write', twoArguments, ['gateway']);

    const registered = transportService.getActionHandlers()['things.write'];
    assert.equal(registered, twoArguments);
    assert.deepEqual(await registered(CorrelatedMessage.create('c', 'things.write', 'HTTP', {}), { caller: 'gateway' }), { caller: 'gateway' });
    assert.deepEqual(await registered(CorrelatedMessage.create('c', 'things.write', 'HTTP', {})), { caller: undefined });
  });

  it('infers the context type for an inline handler', () => {
    transportService.setActionHandler('things.inline', async (_req, context) => {
      const caller: string | undefined = context?.caller;
      return { caller };
    }, ['gateway']);

    // @ts-expect-error a handler's second argument is the context, not anything else
    transportService.setActionHandler('things.wrong', async (_req: CorrelatedMessage, context: number) => ({ context }), ['gateway']);
  });
});
