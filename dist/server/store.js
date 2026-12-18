"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentStore = void 0;
// Simple in-memory store for orders and a lookup map for idempotency keys
class PaymentStore {
    orders = new Map();
    idempotencyIndex = new Map();
    getById(orderId) {
        return this.orders.get(orderId);
    }
    getByIdempotencyKey(key) {
        const orderId = this.idempotencyIndex.get(key);
        if (!orderId) {
            return undefined;
        }
        return this.orders.get(orderId);
    }
    save(transaction) {
        this.orders.set(transaction.id, transaction);
        this.idempotencyIndex.set(transaction.idempotencyKey, transaction.id);
    }
    listAll() {
        return Array.from(this.orders.values());
    }
}
exports.PaymentStore = PaymentStore;
