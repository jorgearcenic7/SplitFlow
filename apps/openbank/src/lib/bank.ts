import { assertCents, type Cents } from "@splitflow/domain";

export interface Account {
  id: string;
  holder: string;
  balanceCents: Cents;
  /** Increments on every balance change, so a snapshot can tell it is stale. */
  version: number;
}

/** One side of a transfer. The two entries of a transfer always sum to zero. */
export interface LedgerEntry {
  id: string;
  transferId: string;
  accountId: string;
  amountCents: Cents;
  createdAt: string;
}

export interface TransferRequest {
  fromAccountId: string;
  toAccountId: string;
  amountCents: Cents;
  /** The payer keeps at least this much after the transfer. */
  reserveCents: Cents;
  /** Free reference for the payee, such as a SplitFlow payment intent id. */
  reference: string;
}

export interface Transfer extends TransferRequest {
  id: string;
  createdAt: string;
}

export type TransferErrorCode =
  | "INVALID_REQUEST"
  | "ACCOUNT_NOT_FOUND"
  | "INSUFFICIENT_FUNDS"
  | "RESERVE_BREACH"
  | "IDEMPOTENCY_CONFLICT";

export type TransferResult =
  | { ok: true; transfer: Transfer; replayed: boolean }
  | { ok: false; code: TransferErrorCode; message: string };

const REFERENCE_MAX_LENGTH = 80;

/**
 * An in-memory bank with a double-entry ledger. Every check runs before any change, so a
 * refused transfer leaves no trace. Persistence comes with the database in a later PR.
 */
export class Bank {
  private readonly accounts = new Map<string, Account>();
  private readonly transfers: Transfer[] = [];
  private readonly ledger: LedgerEntry[] = [];
  private readonly idempotency = new Map<string, { fingerprint: string; transfer: Transfer }>();

  constructor(accounts: Omit<Account, "version">[]) {
    for (const account of accounts) {
      assertCents(account.balanceCents);
      this.accounts.set(account.id, { ...account, version: 0 });
    }
  }

  getAccount(id: string): Account | undefined {
    const account = this.accounts.get(id);
    return account && { ...account };
  }

  listAccounts(): Account[] {
    return [...this.accounts.values()].map((account) => ({ ...account }));
  }

  /** Ledger entries of one account, newest first. */
  listEntries(accountId: string): LedgerEntry[] {
    return this.ledger.filter((entry) => entry.accountId === accountId).reverse();
  }

  getTransfer(id: string): Transfer | undefined {
    const transfer = this.transfers.find((candidate) => candidate.id === id);
    return transfer && { ...transfer };
  }

  /**
   * Moves money between two accounts once per idempotency key. Repeating a key with the
   * same request returns the first transfer; repeating it with another request is refused.
   */
  transfer(request: TransferRequest, idempotencyKey: string): TransferResult {
    const fingerprint = JSON.stringify(request);
    const previous = this.idempotency.get(idempotencyKey);
    if (previous) {
      return previous.fingerprint === fingerprint
        ? { ok: true, transfer: { ...previous.transfer }, replayed: true }
        : { ok: false, code: "IDEMPOTENCY_CONFLICT", message: "This idempotency key was used for another transfer." };
    }

    const problem = this.check(request);
    if (problem) {
      return { ok: false, ...problem };
    }

    const from = this.accounts.get(request.fromAccountId)!;
    const to = this.accounts.get(request.toAccountId)!;
    const createdAt = new Date().toISOString();
    const transfer: Transfer = { ...request, id: `tr_${crypto.randomUUID()}`, createdAt };

    from.balanceCents -= request.amountCents;
    from.version += 1;
    to.balanceCents += request.amountCents;
    to.version += 1;
    this.transfers.push(transfer);
    this.ledger.push(
      this.entry(transfer, from.id, -request.amountCents),
      this.entry(transfer, to.id, request.amountCents),
    );
    this.idempotency.set(idempotencyKey, { fingerprint, transfer });
    return { ok: true, transfer: { ...transfer }, replayed: false };
  }

  /** The read-only check that transfer() runs first. Returns the problem, or null. */
  check(request: TransferRequest): { code: TransferErrorCode; message: string } | null {
    const { fromAccountId, toAccountId, amountCents, reserveCents, reference } = request;
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return { code: "INVALID_REQUEST", message: "The amount must be a positive whole number of cents." };
    }
    if (!Number.isSafeInteger(reserveCents) || reserveCents < 0) {
      return { code: "INVALID_REQUEST", message: "The reserve must be zero or a positive whole number of cents." };
    }
    if (reference.length === 0 || reference.length > REFERENCE_MAX_LENGTH) {
      return { code: "INVALID_REQUEST", message: `The reference must have 1 to ${REFERENCE_MAX_LENGTH} characters.` };
    }
    if (fromAccountId === toAccountId) {
      return { code: "INVALID_REQUEST", message: "The payer and the payee must be different accounts." };
    }
    const from = this.accounts.get(fromAccountId);
    if (!from || !this.accounts.has(toAccountId)) {
      return { code: "ACCOUNT_NOT_FOUND", message: "Unknown account." };
    }
    if (from.balanceCents < amountCents) {
      return { code: "INSUFFICIENT_FUNDS", message: "The balance does not cover this amount." };
    }
    if (from.balanceCents - amountCents < reserveCents) {
      return { code: "RESERVE_BREACH", message: "This transfer would leave less than the reserve." };
    }
    return null;
  }

  private entry(transfer: Transfer, accountId: string, amountCents: Cents): LedgerEntry {
    return {
      id: `le_${crypto.randomUUID()}`,
      transferId: transfer.id,
      accountId,
      amountCents,
      createdAt: transfer.createdAt,
    };
  }
}
