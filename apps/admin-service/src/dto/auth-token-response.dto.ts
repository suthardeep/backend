import { ApiProperty } from '@nestjs/swagger';

export class AuthTokenResponseDto {
  @ApiProperty({
    description: 'JWT access token (valid for 1 hour)',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjNlNDU2Ny1lODliLTEyZDMtYTQ1Ni00MjY2MTQxNzQwMDAiLCJlbWFpbCI6ImFkbWluQGFhdmFrLmNvbSIsInR5cGUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsImF1dGhfc291cmNlIjoibG9jYWwiLCJwZXJtaXNzaW9ucyI6WyJhZG1pbi5tYW5hZ2VfdmVuZG9ycyIsImFkbWluLmFwcHJvdmVfdmVuZG9yIiwiYWRtaW4ucmVqZWN0X3ZlbmRvciIsImFkbWluLnZpZXdfYW5hbHl0aWNzIiwiYWRtaW4ubWFuYWdlX2NhdGVnb3JpZXMiXSwiaWF0IjoxNzM0MDAwMDAwLCJleHAiOjE3MzQwMDM2MDAsImlzcyI6ImFhdmFrLWJhY2tlbmQifQ',
  })
  accessToken: string;

  @ApiProperty({
    description: 'JWT refresh token (valid for 7 days)',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjNlNDU2Ny1lODliLTEyZDMtYTQ1Ni00MjY2MTQxNzQwMDAiLCJ0eXBlIjoiYWRtaW4iLCJpYXQiOjE3MzQwMDAwMDAsImV4cCI6MTczNDYwNDgwMH0',
  })
  refreshToken: string;
}
