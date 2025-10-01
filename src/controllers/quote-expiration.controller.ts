import { Controller, Post, Param, Body, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { QuoteExpirationService } from '../services/quote-expiration.service';
import { SetExpirationDto } from '../dto/set-expiration.dto';

@ApiTags('Quote Expiration')
@Controller('quotes')
export class QuoteExpirationController {
  constructor(private readonly quoteExpirationService: QuoteExpirationService) {}

  @Post(':id/expiration')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set expiration date for a quote' })
  @ApiParam({ name: 'id', description: 'Quote ID' })
  @ApiBody({ type: SetExpirationDto })
  @ApiResponse({
    status: 200,
    description: 'Quote expiration set successfully'
  })
  @ApiResponse({
    status: 404,
    description: 'Quote not found'
  })
  async setQuoteExpiration(
    @Param('id') quoteId: string,
    @Body() setExpirationDto: SetExpirationDto,
  ): Promise<{ message: string; expiresAt: Date }> {
    await this.quoteExpirationService.setQuoteExpiration(
      quoteId,
      setExpirationDto.daysUntilExpiration
    );

    // Get the updated quote to return the expiration date
    const quote = await this.quoteExpirationService['quoteRepository'].findOne({
      where: { id: quoteId },
      select: ['expiresAt']
    });

    return {
      message: 'Quote expiration set successfully',
      expiresAt: quote.expiresAt
    };
  }

  @Get(':id/expiration/check')
  @ApiOperation({ summary: 'Check if a quote has expired' })
  @ApiParam({ name: 'id', description: 'Quote ID' })
  @ApiResponse({
    status: 200,
    description: 'Quote expiration status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        expired: { type: 'boolean', description: 'Whether the quote has expired' },
        expiresAt: { type: 'string', format: 'date-time', description: 'When the quote expires (if set)' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Quote not found'
  })
  async checkQuoteExpiration(@Param('id') quoteId: string): Promise<{
    expired: boolean;
    expiresAt?: Date;
  }> {
    const isExpired = await this.quoteExpirationService.checkQuoteExpiration(quoteId);

    // Get the quote to return expiration date
    const quote = await this.quoteExpirationService['quoteRepository'].findOne({
      where: { id: quoteId },
      select: ['expiresAt']
    });

    return {
      expired: isExpired,
      expiresAt: quote.expiresAt
    };
  }

  @Post('expiration/check-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Manually trigger expiration check for all quotes (admin only)'
  })
  @ApiResponse({
    status: 200,
    description: 'Expiration check completed successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        processedCount: { type: 'number' }
      }
    }
  })
  async triggerExpirationCheck(): Promise<{
    message: string;
    processedCount: number;
  }> {
    const expiredQuotes = await this.quoteExpirationService.findExpiredQuotes();
    const processedCount = expiredQuotes.length;

    for (const quote of expiredQuotes) {
      await this.quoteExpirationService.processExpiredQuote(quote);
    }

    return {
      message: 'Expiration check completed successfully',
      processedCount
    };
  }
}