import { getConfig } from '../config';
import { liveApi } from './live';
import { getPreviewApi } from './preview';
import type { LovedOnesApi } from './types';

export function getApi(): LovedOnesApi {
  return getConfig().dataSource === 'preview' ? getPreviewApi() : liveApi;
}

export type {
  CreatePaymentInput,
  LovedOnesApi,
  Message,
  MessageStatus,
  PaymentSuccessDetails,
} from './types';
export { ApiError, errorMessage } from './errors';
