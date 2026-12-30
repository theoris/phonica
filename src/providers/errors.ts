export type ProviderErrorCode =
  | 'auth'
  | 'rate-limit'
  | 'network'
  | 'unsupported'
  | 'mic-denied'
  | 'config';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly providerName: string;

  constructor(providerName: string, code: ProviderErrorCode, message: string) {
    super(message);
    this.name = 'ProviderError';
    this.providerName = providerName;
    this.code = code;
  }
}

export function mapHttpError(providerName: string, status: number): ProviderError {
  if (status === 401 || status === 403) {
    return new ProviderError(providerName, 'auth', `${providerName}: Invalid API key or unauthorized (${status}).`);
  }
  if (status === 429) {
    return new ProviderError(providerName, 'rate-limit', `${providerName}: Rate limit or quota exceeded (429).`);
  }
  return new ProviderError(providerName, 'network', `${providerName}: Request failed with status ${status}.`);
}
