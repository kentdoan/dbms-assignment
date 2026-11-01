import { ApiProperty } from '@nestjs/swagger';

export class ApiResponseEnvelope<T> {
  @ApiProperty({ example: 200, description: 'HTTP Status Code' })
  statusCode!: number;

  @ApiProperty({ example: 'Thành công', description: 'Thông điệp phản hồi' })
  message!: string;

  @ApiProperty({ description: 'Dữ liệu trả về (object hoặc array)' })
  content!: T | null;

  @ApiProperty({ example: '2026-11-01T16:00:00.000Z', description: 'Thời gian phản hồi' })
  dateTime!: string;
}
