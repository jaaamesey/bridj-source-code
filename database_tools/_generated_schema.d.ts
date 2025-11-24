export interface PuzzleProgress {
  data: string | null;
  has_won: number;
  puzzle_id: string;
  user_id: number;
}

export interface LoginCode {
  expiry: string | null;
  password: string | null;
  user_id: number | null;
}

export interface PlusPendingRegistration {
  email: string;
  name: string;
  paypal_order_id: string;
  timestamp: string;
  verification_code: string;
}

export interface User {
  email: string | null;
  id: number | null;
  name: string | null;
  session_token: string | null;
  // Hardcoded
  plus_expiry: string | null;
}

export interface DB {
  puzzle_progress: PuzzleProgress;
  login_code: LoginCode;
  plus_pending_registration: PlusPendingRegistration;
  user: User;
  payment_receipt: PaymentReceipt;
  free_plus_keys: FreePlusKeys;
}

export interface FreePlusKeys {
  key: string;
  confirmation_code: string;
  redeemed: number;
}

export interface PaymentReceipt {
  user_id: number | null;
  type: string;
  timestamp: string;
  paypal_order_id: string;
}
