import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';

class ErrorBoundary extends React.Component {
	constructor(props) {
		super(props);
		this.state = { hasError: false, error: null, errorInfo: null };
	}

	static getDerivedStateFromError(error) {
		return { hasError: true };
	}

	componentDidCatch(error, errorInfo) {
		this.setState({ error, errorInfo });
	}

	render() {
		if (this.state.hasError) {
			return (
				<div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
					<Card className="max-w-md w-full">
						<CardHeader>
							<CardTitle>Something went wrong</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<p className="text-gray-600">Please reload the page.</p>
							<Button onClick={() => window.location.reload()} className="w-full">Reload</Button>
						</CardContent>
					</Card>
				</div>
			);
		}
		return this.props.children;
	}
}

export default ErrorBoundary;


