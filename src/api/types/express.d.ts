import { AuthUser } from "../../application/dtos/auth.dto";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export { };
