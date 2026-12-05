import type {
  DemoAccount,
  PendingPayment,
  Transaction,
  WalletSnapshot,
  WalletUser,
} from "@/types/wallet";
import { createIdempotencyKey } from "@/lib/format";

export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export const DEMO_USER: WalletUser = {
  id: "user-001",
  name: "Mahasiswa",
  email: "mahasiswa@gmail.com",
  role: "USER",
};


export const ADMIN_USER: WalletUser = {
  id: "admin-001",
  name: "Admin",
  email: "admin@gmail.com",
  role: "ADMIN",
};

export const DEMO_USERS: DemoAccount[] = [
  {
    id: "merchant-001",
    name: "Kantin",
    email: "kantin@gmail.com",
    role: "MERCHANT",
  },
  {
    id: ADMIN_USER.id,
    name: ADMIN_USER.name,
    email: ADMIN_USER.email,
    role: "ADMIN",
  },
  {
    id: DEMO_USER.id,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    role: "USER",
  },
];

function seededTransactions(): Transaction[] {
  const now = new Date();
  const at = (hours: number, daysAgo = 0) => {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(hours, 30, 0, 0);
    return date.toISOString();
  };
  return [
    {
      id: "tx-01",
      kind: "transfer_out",
      amount: 28500,
      name: "Kantin",
      email: DEMO_USERS[0].email,
      note: "Makan siang",
      status: "completed",
      createdAt: at(12),
    },
    {
      id: "tx-02",
      kind: "topup",
      amount: 500000,
      name: "Top up saldo",
      email: ADMIN_USER.email,
      status: "completed",
      createdAt: at(9),
    },
    {
      id: "tx-03",
      kind: "transfer_out",
      amount: 18000,
      name: "Kantin",
      email: DEMO_USERS[0].email,
      note: "Kopi susu",
      status: "completed",
      createdAt: at(15, 1),
    },
    {
      id: "tx-04",
      kind: "transfer_in",
      amount: 75000,
      name: ADMIN_USER.name,
      email: ADMIN_USER.email,
      note: "Patungan tugas",
      status: "completed",
      createdAt: at(10, 2),
    },
    {
      id: "tx-05",
      kind: "transfer_out",
      amount: 42000,
      name: "Kantin",
      email: DEMO_USERS[0].email,
      status: "completed",
      createdAt: at(13, 3),
    },
  ];
}

export function readDemoSnapshot(role: string): WalletSnapshot {
  const storageKey = `nadi-demo-wallet-${role.toLowerCase()}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const state = JSON.parse(saved) as WalletSnapshot;
      if (
        typeof state.balance === "number" &&
        Array.isArray(state.transactions)
      )
        return state;
    }
  } catch {
    localStorage.removeItem(storageKey);
  }
  return {
    balance: role.toUpperCase() === "ADMIN" ? 5000000 : 1250000,
    transactions: seededTransactions(),
  };
}

function writeSnapshot(role: string, snapshot: WalletSnapshot) {
  localStorage.setItem(
    `nadi-demo-wallet-${role.toLowerCase()}`,
    JSON.stringify(snapshot),
  );
}

function accountForEmail(email: string) {
  return DEMO_USERS.find(
    (account) => account.email.toLowerCase() === email.toLowerCase(),
  );
}

function addIncomingTransaction(
  account: DemoAccount,
  payment: PendingPayment,
  sourceName: string,
  isTopup: boolean,
) {
  if (account.role === "MERCHANT") return;
  const snapshot = readDemoSnapshot(account.role);
  const transaction: Transaction = {
    id: `tx-${createIdempotencyKey()}`,
    kind: isTopup ? "topup" : "transfer_in",
    amount: payment.amount,
    name: sourceName,
    email: payment.email,
    note: payment.note,
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  writeSnapshot(account.role, {
    balance: snapshot.balance + payment.amount,
    transactions: [transaction, ...snapshot.transactions],
  });
}

export function commitDemoPayment(
  role: string,
  kind: "transfer" | "topup",
  payment: PendingPayment,
): WalletSnapshot {
  const state = readDemoSnapshot(role);
  const keyName = `nadi-demo-idempotency-${role.toLowerCase()}`;
  const knownKeys = JSON.parse(localStorage.getItem(keyName) ?? "{}") as Record<
    string,
    Transaction
  >;
  if (knownKeys[payment.key]) return state;

  const transfer = kind === "transfer";
  if (transfer && payment.amount > state.balance)
    throw new Error("Saldo tidak cukup untuk menyelesaikan transfer.");

  const transaction: Transaction = {
    id: `tx-${createIdempotencyKey()}`,
    kind: transfer ? "transfer_out" : "topup",
    amount: payment.amount,
    name: payment.name,
    email: payment.email,
    note: payment.note,
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  const next = {
    balance: transfer ? state.balance - payment.amount : state.balance,
    transactions: [transaction, ...state.transactions],
  };
  knownKeys[payment.key] = transaction;
  localStorage.setItem(keyName, JSON.stringify(knownKeys));
  writeSnapshot(role, next);

  const beneficiary = accountForEmail(payment.email);
  if (beneficiary)
    addIncomingTransaction(
      beneficiary,
      payment,
      role.toUpperCase() === "ADMIN"
        ? "Top up admin"
        : role === "USER"
          ? DEMO_USER.name
          : ADMIN_USER.name,
      kind === "topup",
    );
  return next;
}
