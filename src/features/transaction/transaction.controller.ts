import { Controller, Get, Middlewares, Patch, Path, Query, Request, Response, Route, Security, Tags } from "tsoa";
import { ApiResponse, ErrorResponse, successResponse } from "../../lib/response";
import { AuthRequest } from "../../middlewares/authentication";
import { requireRole } from "../../middlewares/require-role";
import { UserRole } from "../user/user.model";
import {
  AdminTransactionResponse,
  TransactionResponse,
  TransactionStatus,
  TransactionType,
} from "./transaction.model";
import * as transactionService from "./transaction.service";

@Route("transactions")
@Tags("Transaction")
@Security("jwt")
@Response<ErrorResponse>(401, "Unauthorized")
export class TransactionController extends Controller {
  @Get()
  @Middlewares(requireRole(UserRole.ADMIN))
  @Response<ErrorResponse>(403, "Forbidden")
  public async getAllTransactions(
    @Query() type?: TransactionType,
    @Query() status?: TransactionStatus,
  ): Promise<ApiResponse<AdminTransactionResponse[]>> {
    const transactions = await transactionService.getAllTransactions(type, status);
    return successResponse("Transactions retrieved successfully", transactions);
  }

  @Get("me")
  public async getMyTransactions(
    @Request() request: AuthRequest,
    @Query() type?: TransactionType,
  ): Promise<ApiResponse<TransactionResponse[]>> {
    const transactions = await transactionService.getMyTransactions(request.user.email, type);
    return successResponse("Transactions retrieved successfully", transactions);
  }

  @Get("{id}")
  @Response<ErrorResponse>(404, "Transaction not found")
  public async getMyTransaction(
    @Path() id: string,
    @Request() request: AuthRequest,
  ): Promise<ApiResponse<TransactionResponse>> {
    const transaction = await transactionService.getMyTransaction(id, request.user.email);
    return successResponse("Transaction retrieved successfully", transaction);
  }

  @Patch("{id}/retry")
  @Middlewares(requireRole(UserRole.ADMIN))
  @Response<ErrorResponse>(400, "Invalid transaction type")
  @Response<ErrorResponse>(403, "Forbidden")
  @Response<ErrorResponse>(404, "Transaction not found")
  @Response<ErrorResponse>(409, "Transaction cannot be retried")
  public async retryTopup(@Path() id: string): Promise<ApiResponse<TransactionResponse>> {
    const transaction = await transactionService.retryTopup(id);
    const message =
      transaction.status === "COMPLETED" ? "Top up retried successfully" : "Top up retry failed, check failure_reason";
    return successResponse(message, transaction);
  }
}
