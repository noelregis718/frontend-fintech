import React from 'react';
import PageWrapper from '../layout/PageWrapper';

const LoadingState = ({ message = "Loading..." }) => (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-8 pb-15" contentClassName="flex items-center justify-center">
        <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-600">{message}</p>
        </div>
    </PageWrapper>
);

export default LoadingState;
