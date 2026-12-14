import { ApiProperty } from '@nestjs/swagger';

export class LookupEventGuestResponseDTO {
  @ApiProperty({ description: 'verdadeiro quando o telefone já participa do evento' })
  exists: boolean;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'nome público do convidado (primeiro nome e inicial do sobrenome), como aparece no ranking',
  })
  name: string | null;
}
