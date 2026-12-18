"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_TRANSACTION_FEE_PAISE = void 0;
exports.summarizeSettlement = summarizeSettlement;
// We never charge more than ₹500 (50,000 paise) in fees on a single transaction
exports.MAX_TRANSACTION_FEE_PAISE = 50_000;
// Loops through all transactions in whole paise so we never get floating-point rounding drift.
// Only SUCCESS orders count toward gross and fees, and FAILED order IDs are listed separately.
function summarizeSettlement(transactions) {
    let totalGrossPaise = 0;
    let totalFeePaise = 0;
    const failedTransactionIds = [];
    for (const tx of transactions) {
        if (tx.status === "SUCCESS") {
            const grossPaise = Math.trunc(tx.amountInPaise);
            const rawFeePaise = Math.trunc(tx.feeInPaise);
            const cappedFeePaise = Math.min(Math.max(rawFeePaise, 0), exports.MAX_TRANSACTION_FEE_PAISE);
            totalGrossPaise += grossPaise;
            totalFeePaise += cappedFeePaise;
        }
        else if (tx.status === "FAILED") {
            failedTransactionIds.push(tx.id);
        }
    }
    return {
        totalGrossPaise,
        totalFeePaise,
        netSettlementPaise: totalGrossPaise - totalFeePaise,
        failedTransactionIds,
    };
}
