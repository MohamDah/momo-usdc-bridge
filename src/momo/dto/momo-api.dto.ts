// Internal DTOs for MTN API requests/responses

export interface MomoTransferRequest {
  amount: string;
  currency: string; // 'RWF' in production, 'EUR' in sandbox
  externalId: string;
  payee: {
    partyIdType: 'MSISDN';
    partyId: string;
  };
  payerMessage: string;
  payeeNote: string;
}

export interface MomoTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface MomoTransferStatusResponse {
  amount: string;
  currency: string;
  financialTransactionId: string;
  externalId: string;
  payee: {
    partyIdType: string;
    partyId: string;
  };
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED';
  reason?: {
    code: string;
    message: string;
  };
}
