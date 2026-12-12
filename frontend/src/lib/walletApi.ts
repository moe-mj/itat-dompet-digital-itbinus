export type WalletUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type LoginResult = {
  token: string;
  user: WalletUser;
};

export type ApiTransaction = {
  id: string;
  kind: "transfer_in" | "transfer_out" | "topup" | "transfer";
  amount: number;
  name: string;
  email: string;
  note?: string;
  status: "completed" | "pending" | "failed";
  createdAt: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://localhost:7216/api/v1"
).replace(/\/+$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem("nadi-token");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error(
            "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.",
    );
  }

  const text = await response.text();
  let body: unknown;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null
        ? "message" in body && typeof body.message === "string"
          ? body.message
          : "detail" in body && typeof body.detail === "string"
            ? body.detail
            : "title" in body && typeof body.title === "string"
              ? body.title
              : `Permintaan gagal (${response.status}).`
        : typeof body === "string" && body
          ? body
          : `Permintaan gagal (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return body as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseUser(value: unknown): WalletUser {
  if (!isRecord(value)) {
    throw new Error(
      "Respons akun dari server tidak sesuai format yang diharapkan.",
    );
  }
  const id = typeof value.id === "string" ? value.id : value.idUser;
  if (
    typeof id !== "string" ||
    typeof value.email !== "string" ||
    typeof value.role !== "string"
  ) {
    throw new Error(
      "Respons akun dari server tidak sesuai format yang diharapkan.",
    );
  }
  const name =
    typeof value.name === "string"
      ? value.name
      : typeof value.fullName === "string"
        ? value.fullName
        : "";
  if (!name)
    throw new Error(
      "Respons akun dari server tidak menyertakan nama pengguna.",
    );
  return { id, name, email: value.email, role: value.role };
}

function parseTransactions(value: unknown): ApiTransaction[] {
  const list = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : null;
  if (!list)
    throw new Error(
      "Respons riwayat transaksi dari server tidak sesuai format yang diharapkan.",
    );
  return list.map((item) => {
    if (!isRecord(item)) {
      throw new Error("Salah satu data transaksi dari server tidak lengkap.");
    }

    const id =
      typeof item.id === "string" ? item.id : item.idTransaction;
    if (
      typeof id !== "string" ||
      typeof item.amount !== "number" ||
      !Number.isFinite(item.amount) ||
      typeof item.createdAt !== "string"
    ) {
      throw new Error("Salah satu data transaksi dari server tidak lengkap.");
    }

    const rawKind =
      typeof item.kind === "string" ? item.kind.toLowerCase() :
      typeof item.type === "string" ? item.type.toLowerCase() :
      "";
    let kind: ApiTransaction["kind"];
    if (rawKind === "topup") {
      kind = "topup";
    } else if (rawKind === "transfer_in" || rawKind === "transfer_out") {
      kind = rawKind;
    } else if (rawKind === "transfer") {
      const direction =
        typeof item.direction === "string" ? item.direction.toLowerCase() : "";
      if (direction === "credit") kind = "transfer_in";
      else if (direction === "debit") kind = "transfer_out";
      else if (typeof item.toName === "string") kind = "transfer";
      else {
        throw new Error("Jenis transaksi dari server tidak dikenali.");
      }
    } else {
      throw new Error("Jenis transaksi dari server tidak dikenali.");
    }

    const rawStatus =
      typeof item.status === "string" ? item.status.toLowerCase() : "";
    let status: ApiTransaction["status"];
    if (rawStatus === "completed" || rawStatus === "success") {
      status = "completed";
    } else if (rawStatus === "pending" || rawStatus === "processing") {
      status = "pending";
    } else if (rawStatus === "failed") {
      status = "failed";
    } else {
      throw new Error("Status transaksi dari server tidak dikenali.");
    }

    return {
      id,
      kind,
      amount: item.amount,
      name:
        typeof item.fromName === "string" && typeof item.toName === "string"
          ? `${item.fromName} → ${item.toName}`
          : typeof item.name === "string"
            ? item.name
          : typeof item.counterpartyName === "string"
            ? item.counterpartyName
            : typeof item.toName === "string"
              ? item.toName
              : typeof item.fromName === "string"
                ? item.fromName
            : "Transaksi",
      email:
        typeof item.email === "string"
          ? item.email
          : typeof item.toEmail === "string"
            ? item.toEmail
            : typeof item.fromEmail === "string"
              ? item.fromEmail
              : "",
      note: typeof item.note === "string" ? item.note : undefined,
      status,
      createdAt: item.createdAt,
    };
  });
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResult> {
  const body = await request<unknown>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!isRecord(body) || typeof body.token !== "string") {
    throw new Error(
      "Respons login dari server tidak menyertakan access token.",
    );
  }
  const user = isRecord(body.user)
    ? body.user
    : {
        id: body.userId,
        name: body.name,
        email: body.email,
        role: body.role,
      };
  return { token: body.token, user: parseUser(user) };
}

export async function getWallet(): Promise<{ balance: number }> {
  const body = await request<unknown>("/wallet/me");
  if (
    !isRecord(body) ||
    typeof body.balance !== "number" ||
    !Number.isFinite(body.balance)
  ) {
    throw new Error(
      "Respons saldo dari server tidak sesuai format yang diharapkan.",
    );
  }
  return { balance: body.balance };
}

export async function getTransactions(): Promise<ApiTransaction[]> {
  return parseTransactions(await request<unknown>("/transaction/me?pageSize=100"));
}

export async function adminTransactions(): Promise<ApiTransaction[]> {
  return parseTransactions(await request<unknown>("/admin/transactions?pageSize=100"));
}

export async function lookupUser(
  email: string,
): Promise<{ id: string; name: string; email: string }> {
  const body = await request<unknown>(
    `/user/lookup?email=${encodeURIComponent(email)}`,
  );
  if (!isRecord(body) || typeof body.email !== "string") {
    throw new Error(
      "Respons pencarian pengguna dari server tidak sesuai format yang diharapkan.",
    );
  }
  const id = typeof body.id === "string" ? body.id : body.idUser;
  if (typeof id !== "string") {
    throw new Error(
      "Respons pencarian pengguna dari server tidak menyertakan ID pengguna.",
    );
  }
  const name =
    typeof body.name === "string"
      ? body.name
      : typeof body.fullName === "string"
        ? body.fullName
        : "";
  if (!name) throw new Error("Server tidak mengembalikan nama penerima.");
  return { id, name, email: body.email };
}

export async function sendTransfer(
  recipientUserId: string,
  amount: number,
  note: string,
  key: string,
): Promise<void> {
  await retryWhileProcessing(() =>
    request<unknown>("/transfers", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ idToUser: recipientUserId, amount, note }),
    }),
  );
}

export async function topUp(
  userId: string,
  amount: number,
  note: string,
  key: string,
): Promise<void> {
  await retryWhileProcessing(() =>
    request<unknown>("/admin/topups", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ idUser: userId, amount, note }),
    }),
  );
}

async function retryWhileProcessing<T>(
  operation: () => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 409) throw cause;
      if (attempt === 3) {
        throw new ApiError(
          "Pembayaran masih diproses. Periksa aktivitas sebelum mengirim ulang.",
          409,
        );
      }
      await new Promise((resolve) =>
        window.setTimeout(resolve, 1200 * (attempt + 1)),
      );
    }
  }
}

export async function adminUsers(): Promise<WalletUser[]> {
  const body = await request<unknown>("/admin/users");
  const list = Array.isArray(body)
    ? body
    : isRecord(body) && Array.isArray(body.items)
      ? body.items
      : null;
  if (!list)
    throw new Error(
      "Respons daftar pengguna dari server tidak sesuai format yang diharapkan.",
    );
  return list.map(parseUser);
}
