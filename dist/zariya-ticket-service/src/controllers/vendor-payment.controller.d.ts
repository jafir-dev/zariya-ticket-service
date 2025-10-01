import { VendorPaymentService, PaymentRequest, PaymentResponse, InvoiceData } from '../services/vendor-payment.service';
export declare class VendorPaymentController {
    private readonly paymentService;
    constructor(paymentService: VendorPaymentService);
    createPaymentIntent(request: PaymentRequest): Promise<PaymentResponse>;
    handleStripeWebhook(req: any, event: any): Promise<{
        success: boolean;
        message?: string;
    }>;
    getVendorInvoices(vendorId: string): Promise<{
        success: boolean;
        data?: InvoiceData[];
        error?: string;
    }>;
    getVendorEarnings(vendorId: string, period?: 'week' | 'month' | 'year'): Promise<{
        success: boolean;
        data?: {
            totalEarnings: number;
            completedAssignments: number;
            averagePerAssignment: number;
            pendingPayments: number;
            paidPayments: number;
        };
        error?: string;
    }>;
    getInvoicePaymentStatus(invoiceId: string): Promise<{
        success: boolean;
        data?: {
            status: string;
            paidAt?: Date;
            failureReason?: string;
            nextPaymentAttempt?: Date;
        };
        error?: string;
    }>;
    processRefund(invoiceId: string, refundRequest: {
        amount?: number;
        reason?: string;
    }): Promise<PaymentResponse>;
    getVendorDashboard(vendorId: string): Promise<{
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
    }>;
    getPaymentSummary(): Promise<{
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
    }>;
    getOverdueInvoices(limit?: string): Promise<{
        success: boolean;
        data?: InvoiceData[];
        error?: string;
    }>;
    getRevenueAnalytics(period?: 'week' | 'month' | 'year', groupBy?: 'day' | 'week' | 'month'): Promise<{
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
    }>;
}
