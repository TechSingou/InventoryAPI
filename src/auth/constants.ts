import { SetMetadata } from '@nestjs/common';

// P0 fix: secret removed — now read from ConfigService in each guard
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
