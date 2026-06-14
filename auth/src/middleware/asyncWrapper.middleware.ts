import { Request, Response, NextFunction, RequestHandler } from "express";

// ============================================
// ASYNC WRAPPER
// ============================================
type AsyncHandler<TReq = Request> = (
  req: TReq,
  res: Response,
  next: NextFunction,
) => Promise<void>;

export function asyncWrapper<TReq extends Request = Request>(
  fn: AsyncHandler<TReq>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req as TReq, res, next)).catch(next);
  };
}

export default asyncWrapper;
