"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signWebhookPayload = signWebhookPayload;
exports.verifyWebhookSignature = verifyWebhookSignature;
const node_crypto_1 = __importDefault(require("node:crypto"));
// Creates an HMAC-SHA256 hex signature for a webhook payload
function signWebhookPayload(payload, secret) {
    return node_crypto_1.default.createHmac("sha256", secret).update(payload).digest("hex");
}
// Checks that the incoming webhook signature matches our secret without leaking timing info
function verifyWebhookSignature(payload, signatureHeader, secret) {
    if (!signatureHeader || !secret) {
        return false;
    }
    const normalized = signatureHeader.startsWith("sha256=")
        ? signatureHeader.slice("sha256=".length)
        : signatureHeader;
    if (!/^[0-9a-fA-F]+$/.test(normalized) || normalized.length % 2 !== 0) {
        return false;
    }
    const expectedHex = signWebhookPayload(payload, secret);
    const providedBuf = Buffer.from(normalized, "hex");
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (providedBuf.length !== expectedBuf.length) {
        return false;
    }
    return node_crypto_1.default.timingSafeEqual(providedBuf, expectedBuf);
}
