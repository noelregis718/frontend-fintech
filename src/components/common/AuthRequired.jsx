import React from 'react';
import PageWrapper from '../layout/PageWrapper';

const AuthRequired = ({ message = "Please log in to access this page." }) => (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-12" contentClassName="flex items-center justify-center">
        <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Authentication Required</h3>
            <p className="text-gray-600">{message}</p>
        </div>
    </PageWrapper>
);

export default AuthRequired;
