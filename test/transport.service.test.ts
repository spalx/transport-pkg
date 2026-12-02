import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { transportService } from '../dist/index.js';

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
