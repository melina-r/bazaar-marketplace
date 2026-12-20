import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('gateway')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Gateway metadata' })
  getInfo() {
    return this.appService.getGatewayInfo();
  }

  @Get('livez')
  @ApiOperation({ summary: 'Liveness Probe' })
  livez() {
    return this.appService.getHealth();
  }

  @Get('readyz')
  @ApiOperation({ summary: 'Readiness Probe' })
  readyz() {
    return this.appService.getHealth();
  }

  @Get('health')
  @ApiOperation({ summary: 'Liveness / readiness' })
  getHealth() {
    return this.appService.getHealth();
  }
}
