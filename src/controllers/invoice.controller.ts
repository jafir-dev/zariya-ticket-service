import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  NotFoundException,
  BadRequestException,
  HttpStatus,
  Res,
  Headers,
  HttpException,
  // Throttle - will be implemented when rate limiting is needed
} from '@nestjs/common';
import { Response } from 'express';
import { InvoiceService } from '../services/invoice.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { InvoiceStatus } from '../entities/invoice.entity';

@Controller('invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Get(':id')
  async getInvoice(@Param('id') id: string, @Request() req) {
    const invoice = await this.invoiceService.getInvoiceById(id);

    // Check if user has permission to view this invoice
    if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
      throw new BadRequestException('You can only view your own invoices');
    }

    if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
      throw new BadRequestException('You can only view invoices for your supervised tickets');
    }

    return {
      statusCode: HttpStatus.OK,
      message: 'Invoice retrieved successfully',
      data: invoice
    };
  }

  @Get()
  async getUserInvoices(@Request() req) {
    const invoices = await this.invoiceService.getInvoicesByUser(req.user.userId, req.user.role);

    return {
      statusCode: HttpStatus.OK,
      message: 'Invoices retrieved successfully',
      data: invoices
    };
  }

  @Get(':id/download')
  // Throttle - will be implemented when rate limiting is needed (10 requests per minute for PDF downloads)
  async downloadInvoice(@Param('id') id: string, @Request() req, @Res() res: Response) {
    try {
      const invoice = await this.invoiceService.getInvoiceById(id);

      // Check permissions
      if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
        throw new BadRequestException('You can only download your own invoices');
      }

      if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
        throw new BadRequestException('You can only download invoices for your supervised tickets');
      }

      const pdfUrl = await this.invoiceService.getInvoicePdfUrl(id);

      // In a real implementation, you'd stream the file
      // For now, return the URL
      return {
        statusCode: HttpStatus.OK,
        message: 'Invoice download URL retrieved successfully',
        data: { downloadUrl: pdfUrl }
      };
    } catch (error) {
      throw new NotFoundException('Invoice not found or access denied');
    }
  }

  @Put(':id/status')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  async updateInvoiceStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateStatusDto,
    @Request() req
  ) {
    const invoice = await this.invoiceService.updateInvoiceStatus(
      id,
      updateStatusDto.status,
      updateStatusDto.notes
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Invoice status updated successfully',
      data: invoice
    };
  }

  @Post(':id/receipt')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  // Throttle - will be implemented when rate limiting is needed (5 receipt creations per minute)
  async createReceipt(
    @Param('id') id: string,
    @Body() createReceiptDto: CreateReceiptDto,
    @Request() req
  ) {
    const receipt = await this.invoiceService.createReceipt(
      id,
      createReceiptDto.paymentMethod,
      createReceiptDto.transactionId,
      createReceiptDto.notes
    );

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Receipt created successfully',
      data: receipt
    };
  }

  @Get('receipts/:id')
  async getReceipt(@Param('id') id: string, @Request() req) {
    const receipt = await this.invoiceService.getReceiptById(id);

    // Check permissions
    const invoice = receipt.invoice;
    if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
      throw new BadRequestException('You can only view your own receipts');
    }

    if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
      throw new BadRequestException('You can only view receipts for your supervised tickets');
    }

    return {
      statusCode: HttpStatus.OK,
      message: 'Receipt retrieved successfully',
      data: receipt
    };
  }

  @Get('receipts/:id/download')
  // Throttle - will be implemented when rate limiting is needed (10 requests per minute for receipt downloads)
  async downloadReceipt(@Param('id') id: string, @Request() req, @Res() res: Response) {
    try {
      const receipt = await this.invoiceService.getReceiptById(id);

      // Check permissions
      const invoice = receipt.invoice;
      if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
        throw new BadRequestException('You can only download your own receipts');
      }

      if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
        throw new BadRequestException('You can only download receipts for your supervised tickets');
      }

      const pdfUrl = await this.invoiceService.getReceiptPdfUrl(id);

      return {
        statusCode: HttpStatus.OK,
        message: 'Receipt download URL retrieved successfully',
        data: { downloadUrl: pdfUrl }
      };
    } catch (error) {
      throw new NotFoundException('Receipt not found or access denied');
    }
  }
}

// DTOs
export class UpdateStatusDto {
  status: InvoiceStatus;
  notes?: string;
}

export class CreateReceiptDto {
  paymentMethod: string;
  transactionId?: string;
  notes?: string;
}