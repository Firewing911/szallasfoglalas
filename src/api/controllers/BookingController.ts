import { Request, Response } from "express";
import { CreateBookingDto, UpdateBookingDto } from "../../application/dtos/booking.dto";
import { BookingService } from "../../application/services/BookingService";

export class BookingController {
  constructor(private readonly bookingService: BookingService) { }

  list = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bookingService.list(req.user!));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    res.status(200).json(await this.bookingService.getById(id, req.user!));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingService.create(req.user!.id, req.body as CreateBookingDto);
    res.status(201).json(booking);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    const booking = await this.bookingService.update(id, req.user!, req.body as UpdateBookingDto);
    res.status(200).json(booking);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    await this.bookingService.cancel(id, req.user!);
    res.status(204).send();
  };
}
