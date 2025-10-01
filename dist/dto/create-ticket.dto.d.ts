import { TicketPriority } from '../entities/ticket.entity';
import { TicketLocationDto } from './ticket-location.dto';
export declare class CreateTicketDto {
    title: string;
    description: string;
    priority?: TicketPriority;
    category?: string;
    location: TicketLocationDto;
    mediaFileIds?: string[];
}
