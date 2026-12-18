"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const node_crypto_1 = __importDefault(require("node:crypto"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const payment_1 = require("../payment");
const store_1 = require("./store");
const webhook_1 = require("./webhook");
const VALID_PROVIDERS = new Set([
    "razorpay",
    "stripe",
]);
const VALID_STATUSES = new Set([
    "PENDING",
    "SUCCESS",
    "FAILED",
]);
function isPaymentProvider(value) {
    return typeof value === "string" && VALID_PROVIDERS.has(value);
}
function isTransactionStatus(value) {
    return typeof value === "string" && VALID_STATUSES.has(value);
}
function createApp(options = {}) {
    const app = (0, express_1.default)();
    const store = options.store ?? new store_1.PaymentStore();
    const webhookSecret = options.webhookSecret ?? process.env.WEBHOOK_SECRET ?? "dev-webhook-secret";
    app.use((0, cors_1.default)());
    // Keep the raw request bytes so we can verify the webhook signature accurately
    app.use(express_1.default.json({
        verify: (req, _res, buf) => {
            req.rawBody = buf;
        },
    }));
    app.get("/health", (_req, res) => {
        res.status(200).json({ ok: true });
    });
    // Create a new PENDING order, or hand back the existing one if the idempotencyKey was already used
    app.post("/api/payments/create", (req, res) => {
        const body = req.body;
        if (!body || typeof body !== "object") {
            res.status(400).json({ error: "Request body must be a JSON object" });
            return;
        }
        const { amountInPaise, provider, idempotencyKey } = body;
        if (typeof amountInPaise !== "number" ||
            !Number.isInteger(amountInPaise) ||
            amountInPaise <= 0) {
            res.status(400).json({
                error: "amountInPaise must be a positive integer",
            });
            return;
        }
        if (!isPaymentProvider(provider)) {
            res.status(400).json({
                error: "provider must be either 'razorpay' or 'stripe'",
            });
            return;
        }
        if (typeof idempotencyKey !== "string" ||
            idempotencyKey.trim().length === 0) {
            res.status(400).json({
                error: "idempotencyKey must be a non-empty string",
            });
            return;
        }
        const trimmedKey = idempotencyKey.trim();
        const existingOrder = store.getByIdempotencyKey(trimmedKey);
        if (existingOrder) {
            res.status(200).json(existingOrder);
            return;
        }
        const gateway = payment_1.PaymentFactory.getGateway(provider);
        const feeInPaise = gateway.calculateFee(amountInPaise);
        const now = new Date().toISOString();
        const newOrder = {
            id: `ord_${node_crypto_1.default.randomUUID()}`,
            amountInPaise,
            feeInPaise,
            provider,
            status: "PENDING",
            idempotencyKey: trimmedKey,
            createdAt: now,
            updatedAt: now,
        };
        store.save(newOrder);
        res.status(201).json(newOrder);
    });
    // Handle gateway webhook callbacks: verify signature first, then move PENDING -> SUCCESS or FAILED
    app.post("/api/payments/webhook", (req, res) => {
        const reqWithRaw = req;
        const rawPayload = reqWithRaw.rawBody ?? JSON.stringify(req.body ?? {});
        const signatureHeader = req.header("x-webhook-signature");
        if (!(0, webhook_1.verifyWebhookSignature)(rawPayload, signatureHeader, webhookSecret)) {
            res.status(401).json({ error: "Invalid or missing webhook signature" });
            return;
        }
        const body = req.body;
        if (!body || typeof body !== "object") {
            res.status(400).json({ error: "Request body must be a JSON object" });
            return;
        }
        const { orderId, status } = body;
        if (typeof orderId !== "string" || orderId.trim().length === 0) {
            res.status(400).json({ error: "orderId must be a non-empty string" });
            return;
        }
        if (status !== "SUCCESS" && status !== "FAILED") {
            res.status(400).json({
                error: "status must be 'SUCCESS' or 'FAILED'",
            });
            return;
        }
        const existingOrder = store.getById(orderId.trim());
        if (!existingOrder) {
            res.status(404).json({ error: `Order not found: ${orderId}` });
            return;
        }
        // State guard: once an order is SUCCESS or FAILED, never let another webhook overwrite it
        if (existingOrder.status !== "PENDING") {
            res.status(409).json({
                error: `Order ${existingOrder.id} is already finalized with status ${existingOrder.status}`,
            });
            return;
        }
        const updatedOrder = {
            ...existingOrder,
            status,
            updatedAt: new Date().toISOString(),
        };
        store.save(updatedOrder);
        res.status(200).json(updatedOrder);
    });
    // Return all orders (or filter by ?status=) along with the settlement summary
    app.get("/api/payments", (req, res) => {
        const statusParam = req.query.status;
        if (statusParam !== undefined) {
            if (!isTransactionStatus(statusParam)) {
                res.status(400).json({
                    error: "status filter must be one of PENDING, SUCCESS, FAILED",
                });
                return;
            }
        }
        const allTransactions = store.listAll();
        const transactions = statusParam
            ? allTransactions.filter((tx) => tx.status === statusParam)
            : allTransactions;
        const summary = (0, payment_1.summarizeSettlement)(transactions);
        res.status(200).json({
            transactions,
            summary,
        });
    });
    return app;
}
