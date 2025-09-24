import React from 'react';

// Lightweight dialog primitives to avoid external dependency
// API compatible with existing usage in the codebase.

export function Dialog({ open, onOpenChange, children }) {
	if (!open) return null;
	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={() => onOpenChange?.(false)}>
			{/* Stop propagation so clicks inside content don't close */}
			<div onClick={(e) => e.stopPropagation()} className="w-full h-full flex items-center justify-center">
				{children}
			</div>
		</div>
	);
}

export function DialogContent({ className = '', children }) {
	return (
		<div className={`relative bg-white rounded-2xl shadow-2xl ${className}`}>
			{children}
		</div>
	);
}

export function DialogHeader({ className = '', children }) {
	return (
		<div className={`p-5 border-b ${className}`}>
			{children}
		</div>
	);
}

export function DialogTitle({ className = '', children }) {
	return (
		<h3 className={`font-semibold text-gray-900 ${className}`}>{children}</h3>
	);
}

export function DialogFooter({ className = '', children }) {
	return (
		<div className={`p-5 border-t flex justify-end gap-2 ${className}`}>{children}</div>
	);
}
