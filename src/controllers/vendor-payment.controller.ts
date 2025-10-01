import { Controller, Post, Get, Put, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { VendorPaymentService, PaymentRequest, PaymentResponse, InvoiceData } from '../services/vendor-payment.service';

@ApiTags('vendor-payments')
@Controller('api/vendor-payments')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class VendorPaymentController {
  constructor(private readonly paymentService: VendorPaymentService) {}

  @Post('create-payment-intent')
  @Roles(UserRole.TENANT, UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Create payment intent for completed assignment' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      assignmentId: { type: 'string', example: 'assignment-uuid-123' },
      amount: { type: 'number', example: 150.00 },
      currency: { type: 'string', example: 'USD' },
      description: { type: 'string', example: 'Payment for plumbing repair' },
    },
  }})
  @ApiResponse({ status: 200, description: 'Payment intent created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid payment request' })
  @ApiResponse({ status: 404, description: 'Assignment not found' })
  async createPaymentIntent(@Body() request: PaymentRequest): Promise<PaymentResponse> {
    return await this.paymentService.createPaymentIntent(request);
  }

  @Post('webhook/stripe')
  @ApiOperation({ summary: 'Handle Stripe webhook events' })
  @ApiResponse({ status: 200, description: 'Webhook event processed successfully' })
  async handleStripeWebhook(@Req() req: any, @Body() event: any): Promise<{ success: boolean; message?: string }> {
    // Verify webhook signature in production
    const signature = req.headers['stripe-signature'];

    // TODO: Verify webhook signature with Stripe
    // const isValid = this.verifyWebhookSignature(rawBody, signature);
    // if (!isValid) {
    //   return { success: false, message: 'Invalid webhook signature' };
    // }

    return await this.paymentService.handleWebhookEvent(event);
  }

  @Get('invoices/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get invoices for a specific vendor' })
  @ApiResponse({ status: 200, description: 'Invoices retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async getVendorInvoices(@Param('vendorId') vendorId: string): Promise<{
    success: boolean;
    data?: InvoiceData[];
    error?: string;
  }> {
    try {
      const invoices = await this.paymentService.getVendorInvoices(vendorId);
      return {
        success: true,
        data: invoices,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('earnings/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get vendor earnings summary' })
  @ApiResponse({ status: 200, description: 'Earnings summary retrieved successfully' })
  async getVendorEarnings(
    @Param('vendorId') vendorId: string,
    @Query('period') period: 'week' | 'month' | 'year' = 'month'
  ): Promise<{
    success: boolean;
    data?: {
      totalEarnings: number;
      completedAssignments: number;
      averagePerAssignment: number;
      pendingPayments: number;
      paidPayments: number;
    };
    error?: string;
  }> {
    try {
      const earnings = await this.paymentService.getVendorEarnings(vendorId, period);
      return {
        success: true,
        data: earnings,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('invoice/:invoiceId/status')
  @Roles(UserRole.TENANT, UserRole.VENDOR, UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get payment status for a specific invoice' })
  @ApiResponse({ status: 200, description: 'Payment status retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async getInvoicePaymentStatus(@Param('invoiceId') invoiceId: string): Promise<{
    success: boolean;
    data?: {
      status: string;
      paidAt?: Date;
      failureReason?: string;
      nextPaymentAttempt?: Date;
    };
    error?: string;
  }> {
    try {
      const status = await this.paymentService.getInvoicePaymentStatus(invoiceId);
      return {
        success: true,
        data: status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Post('invoice/:invoiceId/refund')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Process refund for a paid invoice' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      amount: { type: 'number', example: 50.00 },
      reason: { type: 'string', example: 'Customer requested partial refund' },
    },
  }})
  @ApiResponse({ status: 200, description: 'Refund processed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid refund request' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async processRefund(
    @Param('invoiceId') invoiceId: string,
    @Body() refundRequest: { amount?: number; reason?: string }
  ): Promise<PaymentResponse> {
    return await this.paymentService.processRefund(
      invoiceId,
      refundRequest.amount,
      refundRequest.reason
    );
  }

  @Get('dashboard/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get vendor payment dashboard data' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getVendorDashboard(@Param('vendorId') vendorId: string): Promise<{
    success: boolean;
    data?: {
      summary: {
        totalEarnings: number;
        pendingPayments: number;
        paidPayments: number;
        completedAssignments: number;
      };
      recentInvoices: InvoiceData[];
      earningsByPeriod: {
        week: any;
        month: any;
        year: any;
      };
    };
    error?: string;
  }> {
    try {
      const [currentMonthEarnings, weekEarnings, yearEarnings, invoices] = await Promise.all([
        this.paymentService.getVendorEarnings(vendorId, 'month'),
        this.paymentService.getVendorEarnings(vendorId, 'week'),
        this.paymentService.getVendorEarnings(vendorId, 'year'),
        this.paymentService.getVendorInvoices(vendorId),
      ]);

      return {
        success: true,
        data: {
          summary: currentMonthEarnings,
          recentInvoices: invoices.slice(0, 10), // Last 10 invoices
          earningsByPeriod: {
            week: weekEarnings,
            month: currentMonthEarnings,
            year: yearEarnings,
          },
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('admin/summary')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get payment system summary (admin only)' })
  @ApiResponse({ status: 200, description: 'Payment summary retrieved successfully' })
  async getPaymentSummary(): Promise<{
    success: boolean;
    data?: {
      totalRevenue: number;
      totalProcessingFees: number;
      totalInvoices: number;
      paidInvoices: number;
      pendingInvoices: number;
      overdueInvoices: number;
      averageProcessingTime: number;
      refundRate: number;
    };
    error?: string;
  }> {
    try {
      // TODO: Implement actual summary calculation when needed
      // This would aggregate data from all invoices and payments
      return {
        success: true,
        data: {
          totalRevenue: 0,
          totalProcessingFees: 0,
          totalInvoices: 0,
          paidInvoices: 0,
          pendingInvoices: 0,
          overdueInvoices: 0,
          averageProcessingTime: 0,
          refundRate: 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('admin/overdue')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get overdue invoices (admin only)' })
  @ApiResponse({ status: 200, description: 'Overdue invoices retrieved successfully' })
  async getOverdueInvoices(@Query('limit') limit: string = '50'): Promise<{
    success: boolean;
    data?: InvoiceData[];
    error?: string;
  }> {
    try {
      // TODO: Implement actual overdue invoice retrieval
      // This would query invoices with status 'OVERDUE'
      return {
        success: true,
        data: [],
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('analytics/revenue')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get revenue analytics (admin only)' })
  @ApiResponse({ status: 200, description: 'Revenue analytics retrieved successfully' })
  async getRevenueAnalytics(
    @Query('period') period: 'week' | 'month' | 'year' = 'month',
    @Query('groupBy') groupBy: 'day' | 'week' | 'month' = 'day'
  ): Promise<{
    success: boolean;
    data?: {
      period: string;
      groupBy: string;
      revenue: Array<{
        period: string;
        revenue: number;
        invoices: number;
        averageAmount: number;
      }>;
      totalRevenue: number;
      growthRate: number;
    };
    error?: string;
  }> {
    try {
      // TODO: Implement actual revenue analytics
      // This would aggregate revenue data by the specified period and grouping
      return {
        success: true,
        data: {
          period,
          groupBy,
          revenue: [],
          totalRevenue: 0,
          growthRate: 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}