import { Transaction } from "@prisma/client";
import { getExplorerTxUrl } from "../../config/blockchain";
import { prisma } from "../../config/prisma";
import { weiToEth } from "../../lib/eth";
import { HttpError } from "../../lib/http-error";
import { fulfillTopup } from "../payment/payment.service";
import {
  AdminTransactionResponse,
  TransactionResponse,
  TransactionStatus,
  TransactionType,
} from "./transaction.model";

export function toTransactionResponse(transaction: Transaction): TransactionResponse {
  const amountWei = transaction.amountWei?.toFixed() ?? null;

  return {
    id: transaction.id,
    order_id: transaction.orderId,
    type: transaction.type as TransactionType,
    campaign_id: transaction.campaignId,
    amount: transaction.amount.toNumber(),
    amount_eth: amountWei === null ? null : weiToEth(amountWei),
    amount_wei: amountWei,
    platform_fee: transaction.platformFee.toNumber(),
    total_amount: transaction.amount.plus(transaction.platformFee).toNumber(),
    payment_type: transaction.paymentType,
    payment_url: transaction.paymentUrl,
    status: transaction.status as TransactionStatus,
    tx_hash: transaction.txHashSepolia,
    tx_url: transaction.txHashSepolia ? getExplorerTxUrl(transaction.txHashSepolia) : null,
    transfer_tx_hash: transaction.transferTxHash,
    transfer_tx_url: transaction.transferTxHash ? getExplorerTxUrl(transaction.transferTxHash) : null,
    failure_reason: transaction.failureReason,
    created_at: transaction.createdAt,
    updated_at: transaction.updatedAt,
  };
}

export async function getMyTransactions(email: string, type?: TransactionType): Promise<TransactionResponse[]> {
  const transactions = await prisma.transaction.findMany({
    where: { user: { email }, ...(type && { type }) },
    orderBy: { createdAt: "desc" },
  });

  return transactions.map(toTransactionResponse);
}

export async function getMyTransaction(id: string, email: string): Promise<TransactionResponse> {
  const transaction = await prisma.transaction.findFirst({ where: { id, user: { email } } });

  if (!transaction) {
    throw new HttpError(404, "Transaction not found", `No transaction found with id ${id}`);
  }

  return toTransactionResponse(transaction);
}

export async function getAllTransactions(
  type?: TransactionType,
  status?: TransactionStatus,
): Promise<AdminTransactionResponse[]> {
  const transactions = await prisma.transaction.findMany({
    where: { ...(type && { type }), ...(status && { status }) },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return transactions.map(({ user, ...transaction }) => ({
    ...toTransactionResponse(transaction),
    user: { id: user.id, name: user.name, email: user.email, wallet_address: user.walletAddress },
  }));
}

export async function retryTopup(id: string): Promise<TransactionResponse> {
  const transaction = await prisma.transaction.findUnique({ where: { id } });

  if (!transaction) {
    throw new HttpError(404, "Transaction not found", `No transaction found with id ${id}`);
  }

  if (transaction.type !== TransactionType.TOPUP) {
    throw new HttpError(400, "Invalid transaction type", "Only top up transactions can be retried");
  }

  const { count } = await prisma.transaction.updateMany({
    where: { id, status: TransactionStatus.ONCHAIN_FAILED },
    data: { status: TransactionStatus.SETTLEMENT },
  });

  if (count === 0) {
    throw new HttpError(409, "Transaction cannot be retried", `Transaction status is ${transaction.status}, expected ONCHAIN_FAILED`);
  }

  return toTransactionResponse(await fulfillTopup(id));
}
