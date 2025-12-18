import React, { useState } from 'react';
import { useStripePayments } from '../../hooks/useStripePayments';
import { isStripeConfigured } from '../../config/stripe';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Webhook, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

/**
 * StripeWebhookHandler Component
 * Handles Stripe webhook events for testing and development
 */
export default function StripeWebhookHandler({ className = "" }) {
	const { handleWebhook, loading, error } = useStripePayments();
	const [webhookData, setWebhookData] = useState({});
	const [lastResult, setLastResult] = useState(null);

	/**
	 * Handle webhook event processing
	 */
	const handleProcessWebhook = async () => {
		console.log('🔄 StripeWebhookHandler.handleProcessWebhook - Processing webhook:', webhookData);
		
		try {
			const result = await handleWebhook(webhookData);
			
			if (result.success) {
				console.log('✅ StripeWebhookHandler.handleProcessWebhook - Success:', result.data);
				setLastResult(result.data);
				toast.success('Webhook processed successfully!');
			} else {
				console.error('❌ StripeWebhookHandler.handleProcessWebhook - Failed:', result.error);
				toast.error(result.error || 'Failed to process webhook');
			}
		} catch (error) {
			console.error('❌ StripeWebhookHandler.handleProcessWebhook - Error:', error);
			toast.error('Failed to process webhook');
		}
	};

	/**
	 * Load sample webhook data
	 */
	const loadSampleWebhook = (eventType) => {
		const sampleWebhooks = {
			payment_intent_succeeded: {
				id: "evt_test_webhook",
				object: "event",
				type: "payment_intent.succeeded",
				data: {
					object: {
						id: "pi_test_payment_intent",
						object: "payment_intent",
						status: "succeeded",
						amount: 1000,
						currency: "usd"
					}
				}
			},
			invoice_paid: {
				id: "evt_test_webhook",
				object: "event",
				type: "invoice.paid",
				data: {
					object: {
						id: "in_test_invoice",
						object: "invoice",
						status: "paid",
						amount_paid: 1000,
						currency: "usd"
					}
				}
			},
			subscription_created: {
				id: "evt_test_webhook",
				object: "event",
				type: "customer.subscription.created",
				data: {
					object: {
						id: "sub_test_subscription",
						object: "subscription",
						status: "active",
						current_period_start: 1640995200,
						current_period_end: 1643673600
					}
				}
			}
		};

		setWebhookData(sampleWebhooks[eventType] || {});
		toast.success(`Loaded sample ${eventType} webhook data`);
	};

	// Check if Stripe is properly configured
	if (!isStripeConfigured) {
		return (
			<Card className={`w-full max-w-2xl mx-auto ${className}`}>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<AlertCircle className="w-5 h-5 text-red-600" />
						Stripe Configuration Error
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="text-center py-8">
						<AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
						<h3 className="text-lg font-semibold text-gray-900 mb-2">Stripe Not Configured</h3>
						<p className="text-gray-600 mb-4">
							Stripe is not properly configured. Please check your environment variables.
						</p>
						<div className="text-sm text-gray-500 mb-4">
							<p>Make sure VITE_STRIPE_PUBLISHABLE_KEY is set in your environment variables.</p>
							<p>Get your key from: https://dashboard.stripe.com/apikeys</p>
						</div>
					</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className={`w-full max-w-2xl mx-auto ${className}`}>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Webhook className="w-5 h-5" />
					Stripe Webhook Handler
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				{/* Sample Webhook Buttons */}
				<div className="space-y-2">
					<label className="text-sm font-medium text-gray-700">
						Load Sample Webhook Data
					</label>
					<div className="flex flex-wrap gap-2">
						<Button
							onClick={() => loadSampleWebhook('payment_intent_succeeded')}
							variant="outline"
							size="sm"
							className="text-green-600 border-green-300 hover:bg-green-50"
						>
							Payment Succeeded
						</Button>
						<Button
							onClick={() => loadSampleWebhook('invoice_paid')}
							variant="outline"
							size="sm"
							className="text-blue-600 border-blue-300 hover:bg-blue-50"
						>
							Invoice Paid
						</Button>
						<Button
							onClick={() => loadSampleWebhook('subscription_created')}
							variant="outline"
							size="sm"
							className="text-purple-600 border-purple-300 hover:bg-purple-50"
						>
							Subscription Created
						</Button>
					</div>
				</div>

				{/* Webhook Data Input */}
				<div className="space-y-2">
					<label className="text-sm font-medium text-gray-700">
						Webhook Data (JSON)
					</label>
					<textarea
						value={JSON.stringify(webhookData, null, 2)}
						onChange={(e) => {
							try {
								setWebhookData(JSON.parse(e.target.value));
							} catch (error) {
								// Invalid JSON, keep current value
							}
						}}
						className="w-full h-32 p-3 border border-gray-300 rounded-lg font-mono text-sm"
						placeholder="Enter webhook JSON data..."
					/>
				</div>

				{/* Process Webhook Button */}
				<Button
					onClick={handleProcessWebhook}
					disabled={loading || Object.keys(webhookData).length === 0}
					className="w-full bg-blue-600 hover:bg-blue-700 text-white"
				>
					{loading ? (
						<Loader2 className="w-4 h-4 mr-2 animate-spin" />
					) : (
						<Webhook className="w-4 h-4 mr-2" />
					)}
					{loading ? 'Processing...' : 'Process Webhook'}
				</Button>

				{/* Error Display */}
				{error && (
					<div className="bg-red-50 p-3 rounded-lg">
						<div className="flex items-center gap-2 text-red-600">
							<AlertCircle className="w-4 h-4" />
							<span className="font-medium">Error:</span>
						</div>
						<div className="text-sm text-red-600 mt-1">{error}</div>
					</div>
				)}

				{/* Result Display */}
				{lastResult && (
					<div className="bg-green-50 p-3 rounded-lg">
						<div className="flex items-center gap-2 text-green-600 mb-2">
							<CheckCircle className="w-4 h-4" />
							<span className="font-medium">Webhook Processed Successfully</span>
						</div>
						<pre className="text-xs text-green-700 bg-green-100 p-2 rounded overflow-auto">
							{JSON.stringify(lastResult, null, 2)}
						</pre>
					</div>
				)}

				{/* Webhook Information */}
				<div className="bg-gray-50 p-3 rounded-lg">
					<div className="text-sm text-gray-600">
						<div className="font-medium mb-1">Webhook Endpoint:</div>
						<div className="font-mono text-xs">POST /api/stripe/webhook</div>
						<div className="text-xs mt-2">
							This endpoint receives webhook events from Stripe and processes them automatically.
							Use this tool for testing webhook event handling.
						</div>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}
