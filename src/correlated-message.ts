import { ZodError } from 'zod';
import { randomUUID } from 'crypto';
import { BadRequestError, BaseError } from '@spalx/rest-pkg';

export class CorrelatedMessage<T = object> {
  public id: string = '';
  public correlation_id: string = '';
  public action: string = '';
  public data: T = {} as T;
  public transport: string = '';

  isError(): this is ErrorCorrelatedMessage<T> {
    return this instanceof ErrorCorrelatedMessage;
  }

  static create<T extends object = object>(
    correlation_id: string,
    action: string,
    transport: string,
    data?: T,
    error?: unknown
  ): CorrelatedMessage<T> {
    if (error) {
      let code = 500;
      let errorMessage = 'Internal Server Error';

      if (error instanceof ZodError) {
        code = 400;
        errorMessage = error.issues.map(iss => iss.message).join(', ');
      } else if (error instanceof BaseError) {
        code = error.code;
        errorMessage = error.message;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      return new ErrorCorrelatedMessage<T>({
        id: randomUUID(),
        correlation_id,
        action,
        transport,
        data: data ?? {} as T,
        code,
        message: errorMessage,
      });
    }

    const msg = new CorrelatedMessage<T>();
    msg.id = randomUUID();
    msg.correlation_id = correlation_id;
    msg.action = action;
    msg.transport = transport;
    msg.data = data ?? {} as T;

    return msg;
  }

  static parse<T extends object = object>(json: string): CorrelatedMessage<T> {
    let obj: unknown;
    try {
      obj = JSON.parse(json);
    } catch {
      throw new BadRequestError('Invalid JSON');
    }
    return this.fromObject<T>(obj);
  }

  static fromObject<T extends object = object>(obj: unknown): CorrelatedMessage<T> {
    if (!obj || typeof obj !== 'object') {
      throw new BadRequestError('Invalid CorrelatedMessage structure');
    }

    const raw: Record<string, unknown> = obj as Record<string, unknown>;

    if (
      typeof raw.id !== 'string' ||
      typeof raw.correlation_id !== 'string' ||
      typeof raw.action !== 'string' ||
      typeof raw.transport !== 'string'
    ) {
      throw new BadRequestError('Invalid CorrelatedMessage structure');
    }

    if (typeof raw.code === 'number' && typeof raw.message === 'string') {
      return new ErrorCorrelatedMessage<T>({
        id: raw.id,
        correlation_id: raw.correlation_id,
        action: raw.action,
        transport: raw.transport,
        data: typeof raw.data === 'object' && raw.data !== null ? raw.data as T : {} as T,
        code: raw.code,
        message: raw.message,
      });
    }

    if (typeof raw.data !== 'object' || raw.data === null) {
      throw new BadRequestError('Invalid CorrelatedMessage structure');
    }

    const message = new CorrelatedMessage<T>();

    message.id = raw.id;
    message.correlation_id = raw.correlation_id;
    message.action = raw.action;
    message.transport = raw.transport;
    message.data = raw.data as T;

    return message;
  }
}

export class ErrorCorrelatedMessage<T = object> extends CorrelatedMessage<T> {
  public code: number = 0;
  public message: string = '';

  constructor(init?: Partial<ErrorCorrelatedMessage<T>>) {
    super();
    if (init) {
      Object.assign(this, init);
    }
  }
}
