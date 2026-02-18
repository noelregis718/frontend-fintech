import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { stripePromise, isStripeConfigured } from '../../config/stripe';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { X, CreditCard, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

function CheckoutForm({ pkg, onPaymentSuccess, onCancel }) {
    const stripe = useStripe();
    const elements = useElements();
    const [isProcessing, setIsProcessing] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [elementError, setElementError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!stripe || !elements || !isReady) return;

        setIsProcessing(true);

        try {
            const { error, paymentIntent } = await stripe.confirmPayment({
                elements,
                confirmParams: {
                    return_url: `${window.location.origin}/chat`,
                },
                redirect: 'if_required',
            });

            if (error) {
                toast.error(error.message || 'Payment failed');
                setIsProcessing(false);
            } else if (paymentIntent && paymentIntent.status === 'succeeded') {
                toast.success('Payment successful!');
                onPaymentSuccess(paymentIntent);
            } else {
                toast.error('Payment status: ' + (paymentIntent?.status || 'unknown'));
                setIsProcessing(false);
            }
        } catch (err) {
            console.error('Stripe Confirmation Error:', err);
            toast.error('An unexpected error occurred during confirmation');
            setIsProcessing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Selected Package</span>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">{pkg.name}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">{pkg.credits} AI Credits</span>
                    <span className="text-lg font-bold text-gray-900">${pkg?.priceUsd || pkg?.price}</span>
                </div>
            </div>

            <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm min-h-[200px] relative">
                {!isReady && !elementError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
                        <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
                    </div>
                )}

                {elementError && (
                    <div className="flex flex-col items-center justify-center py-4 text-red-500">
                        <AlertCircle className="w-8 h-8 mb-2" />
                        <p className="text-xs text-center">{elementError}</p>
                    </div>
                )}

                <PaymentElement
                    onReady={() => setIsReady(true)}
                    onLoadError={(e) => {
                        console.error('Payment Element Load Error:', e);
                        setElementError('Failed to load payment form. Please try again.');
                    }}
                />
            </div>

            <div className="flex gap-3">
                <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={onCancel}
                    disabled={isProcessing}
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                    disabled={!stripe || !isReady || isProcessing}
                >
                    {isProcessing ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <CreditCard className="w-4 h-4 mr-2" />
                            Pay Now
                        </>
                    )}
                </Button>
            </div>
        </form>
    );
}

const StripeCreditPackageModal = ({ isOpen, onClose, pkg, clientSecret, onPaymentSuccess }) => {
    if (!isOpen || !pkg) return null;

    const options = {
        clientSecret,
        appearance: {
            theme: 'stripe',
            variables: {
                colorPrimary: '#6366f1',
                colorBackground: '#ffffff',
                colorText: '#1f2937',
                colorDanger: '#ef4444',
                fontFamily: 'Inter, system-ui, sans-serif',
                spacingUnit: '4px',
                borderRadius: '8px',
            },
        },
    };

    if (!isStripeConfigured) {
        return createPortal(
            <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60">
                <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center">
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Stripe Not Configured</h2>
                    <p className="text-gray-600 mb-6">Please set up your Stripe API keys in the environment variables.</p>
                    <Button onClick={onClose} className="w-full bg-gray-900 text-white">Close</Button>
                </div>
            </div>,
            document.body
        );
    }

    return createPortal(
        <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50/50">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600/10 flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-indigo-600" />
                        </div>
                        <h2 className="text-lg font-bold text-gray-900">Purchase Credits</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    {clientSecret ? (
                        <Elements stripe={stripePromise} options={options}>
                            <CheckoutForm pkg={pkg} onPaymentSuccess={onPaymentSuccess} onCancel={onClose} />
                        </Elements>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                            <p className="text-sm text-gray-500">Initializing secure checkout...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default StripeCreditPackageModal;
