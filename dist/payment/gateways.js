"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentFactory = exports.StripeGateway = exports.RazorpayGateway = exports.BasePaymentGateway = void 0;
// Base blueprint that every payment gateway (Razorpay, Stripe, etc.) extends
class BasePaymentGateway {
    // Make sure we only ever work with whole paise amounts above zero
    assertValidAmount(amountInPaise) {
        if (!Number.isInteger(amountInPaise) || amountInPaise <= 0) {
            throw new Error(`amountInPaise must be a positive integer, received: ${amountInPaise}`);
        }
    }
}
exports.BasePaymentGateway = BasePaymentGateway;
// Razorpay charges a flat 2% fee
class RazorpayGateway extends BasePaymentGateway {
    provider = "razorpay";
    calculateFee(amountInPaise) {
        this.assertValidAmount(amountInPaise);
        return Math.round((amountInPaise * 2) / 100);
    }
}
exports.RazorpayGateway = RazorpayGateway;
// Stripe charges 2.9% plus ₹3 (300 paise) per transaction
class StripeGateway extends BasePaymentGateway {
    provider = "stripe";
    calculateFee(amountInPaise) {
        this.assertValidAmount(amountInPaise);
        return Math.round((amountInPaise * 29) / 1000) + 300;
    }
}
exports.StripeGateway = StripeGateway;
// Picks and returns the right gateway class for a given provider name
class PaymentFactory {
    static getGateway(provider) {
        switch (provider) {
            case "razorpay":
                return new RazorpayGateway();
            case "stripe":
                return new StripeGateway();
            default: {
                const exhaustiveCheck = provider;
                throw new Error(`Unsupported payment provider: ${String(exhaustiveCheck)}`);
            }
        }
    }
}
exports.PaymentFactory = PaymentFactory;
