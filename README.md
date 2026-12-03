# transport-pkg

## Imports

```ts
import {
  ActionContext,
  ActionHandler,
  CorrelatedMessage,
  ErrorCorrelatedMessage,
  transportService,
  TransportAdapter,
  TransportAdapterName,
} from 'transport-pkg';
```

## Action handlers

```ts
transportService.setActionHandler('things.create', async (req, context) => {
  // context?.caller is the sender the transport verified; undefined when the transport verifies no caller.
  return {};
}, ['gateway']);
```

A handler may ignore `context`; a transport that knows nothing about the call may leave it out.
