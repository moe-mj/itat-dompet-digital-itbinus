export type AppPage = "overview" | "activity" | "users";
export type PaymentKind = "transfer" | "topup";
export type TransactionKind = "transfer_in" | "transfer_out" | "topup" | "transfer";
export type TransactionStatus = "completed" | "pending" | "failed";

export type WalletUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type Transaction = {
  id: string;
  kind: TransactionKind;
  amount: number;
  name: string;
  email: string;
  note?: string;
  status: TransactionStatus;
  createdAt: string;
};

export type PendingPayment = {
  userId: string;
  email: string;
  name: string;
  amount: number;
  note: string;
  key: string;
};

export type WalletSnapshot = {
  balance: number;
  transactions: Transaction[];
};

export type DemoAccount = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN" | "MERCHANT";
};
