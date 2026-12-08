export interface IRequest<TRes = unknown> {
  readonly __responseType?: TRes;
}

export interface IRequestHandler<TReq extends IRequest<TRes>, TRes> {
  handle(request: TReq): Promise<TRes>;
}

export type RequestCtor<TReq extends IRequest<TRes>, TRes> = new (
  ...args: never[]
) => TReq;

export type HandlerCtor<TReq extends IRequest<TRes>, TRes> = new (
  ...args: never[]
) => IRequestHandler<TReq, TRes>;

export interface IMediator {
  send<TRes>(request: IRequest<TRes>): Promise<TRes>;
}
