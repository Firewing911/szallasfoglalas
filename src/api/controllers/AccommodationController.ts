import { Request, Response } from "express";
import {
  CreateAccommodationDto,
  CreateRoomDto,
  UpdateAccommodationDto,
  UpdateRoomDto,
} from "../../application/dtos/accommodation.dto";
import { ValidationError } from "../../application/errors/AppError";
import { AccommodationService } from "../../application/services/AccommodationService";
import { logger } from "../../infrastructure/logging/logger";

const MAX_ADDRESS_LENGTH = 300;

export class AccommodationController {
  constructor(private readonly accommodationService: AccommodationService) { }

  list = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.accommodationService.list());
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    res.status(200).json(await this.accommodationService.getById(id));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const accommodation = await this.accommodationService.create(
      req.body as CreateAccommodationDto,
    );
    res.status(201).json(accommodation);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    const accommodation = await this.accommodationService.update(
      id,
      req.body as UpdateAccommodationDto,
    );
    res.status(200).json(accommodation);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    await this.accommodationService.remove(id);
    res.status(204).send();
  };

  addRoom = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    const room = await this.accommodationService.addRoom(id, req.body as CreateRoomDto);
    res.status(201).json(room);
  };

  updateRoom = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    const roomID: string = String(req.params.roomId);
    const room = await this.accommodationService.updateRoom(id, roomID, req.body as UpdateRoomDto);
    res.status(200).json(room);
  };

  removeRoom = async (req: Request, res: Response): Promise<void> => {
    const id: string = String(req.params.id);
    const roomID: string = String(req.params.roomId);
    await this.accommodationService.removeRoom(id, roomID);
    res.status(204).send();
  };

  geocode = async (req: Request, res: Response): Promise<void> => {
    const address = typeof req.query.address === "string" ? req.query.address.trim() : "";
    if (!address) {
      throw new ValidationError([{ field: "address", message: "A cím megadása kötelező." }]);
    }
    if (address.length > MAX_ADDRESS_LENGTH) {
      throw new ValidationError([
        { field: "address", message: `A cím legfeljebb ${MAX_ADDRESS_LENGTH} karakter lehet.` },
      ]);
    }
    res.status(200).json(await this.accommodationService.geocode(address));
  };
}
