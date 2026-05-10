import 'express-serve-static-core';

declare module 'express-serve-static-core' {
  interface Request {
    /** Correlación de acceso HTTP (middleware de logging). */
    requestId?: string;
  }
}

export {};
