import { Request, Response } from 'express';
import { LoginRequestDto, RegisterRequestDto } from '../../application/dtos/auth.dto';
import { AuthService } from '../../application/services/AuthService';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.register(req.body as RegisterRequestDto);
    res.status(201).json(user);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.authService.login(req.body as LoginRequestDto));
  };

  me = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.authService.me(req.user!.id));
  };
}
