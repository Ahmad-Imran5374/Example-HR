import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { TimeOffService } from './time-off.service';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';

@ApiTags('time-off')
@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Post('request')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new time-off request' })
  @ApiResponse({ status: 201, description: 'Request created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 409, description: 'Overlapping request exists' })
  async createRequest(@Body() createDto: CreateTimeOffRequestDto) {
    return this.timeOffService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all time-off requests' })
  @ApiQuery({ name: 'employeeId', required: false })
  @ApiResponse({ status: 200, description: 'List of time-off requests' })
  async findAll(@Query('employeeId') employeeId?: string) {
    return this.timeOffService.findAll(employeeId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a time-off request by ID' })
  @ApiResponse({ status: 200, description: 'Request found' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async findOne(@Param('id') id: string) {
    return this.timeOffService.findOne(id);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a time-off request' })
  @ApiResponse({ status: 200, description: 'Request approved' })
  @ApiResponse({ status: 400, description: 'Request cannot be approved' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async approve(@Param('id') id: string) {
    return this.timeOffService.approve(id);
  }

  @Patch(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a time-off request' })
  @ApiResponse({ status: 200, description: 'Request rejected' })
  @ApiResponse({ status: 400, description: 'Request cannot be rejected' })
  @ApiResponse({ status: 404, description: 'Request not found' })
  async reject(@Param('id') id: string, @Body() body: { reason?: string }) {
    return this.timeOffService.reject(id, body.reason);
  }
}