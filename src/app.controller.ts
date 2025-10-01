import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('App')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'Get API information' })
  getApiInfo() {
    return {
      name: 'Zariya Ticket Service',
      version: '1.0.0',
      description: 'Ticket Management Microservice',
      endpoints: {
        docs: '/api',
        health: '/health',
        tickets: '/tickets',
      },
    };
  }
}