import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { GetSignUpPasswordlessStatusService } from './getSignUpPasswordlessStatus.service';

import { FakeConfigService } from '@/shared/test/services';

describe('GetSignUpPasswordlessStatusService', () => {
  let service: GetSignUpPasswordlessStatusService;

  const configMock = new FakeConfigService();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GetSignUpPasswordlessStatusService, { provide: ConfigService, useValue: configMock }],
    }).compile();

    service = module.get<GetSignUpPasswordlessStatusService>(GetSignUpPasswordlessStatusService);
    jest.clearAllMocks();
  });

  it('should report passwordless sign-up as enabled when the flag is on', () => {
    configMock.get.mockReturnValueOnce(true);

    expect(service.execute()).toEqual({ enabled: true });
    expect(configMock.get).toHaveBeenCalledWith('trial.signupEnabled');
  });

  it('should report passwordless sign-up as disabled when the flag is off', () => {
    configMock.get.mockReturnValueOnce(false);

    expect(service.execute()).toEqual({ enabled: false });
  });

  it('should report passwordless sign-up as disabled when the flag is missing', () => {
    configMock.get.mockReturnValueOnce(undefined);

    expect(service.execute()).toEqual({ enabled: false });
  });
});
