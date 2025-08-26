import React from 'react';

export default function User() {
  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-7xl mx-auto">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">User</h1>
          <p className="text-sm text-gray-600">Profile, subscription, and account settings</p>
        </div>

        {/* Top summary */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Profile card */}
          <div className="md:col-span-1">
            <div className="rounded-xl bg-white border border-gray-200 p-6 text-center">
              <div className="w-24 h-24 mx-auto rounded-full bg-gray-200" />
              <div className="mt-3 font-semibold text-gray-900">Your Name</div>
              <div className="text-sm text-gray-600">user@example.com</div>
              <div className="mt-4 inline-flex items-center gap-2 text-xs text-green-700 bg-green-100 px-2 py-1 rounded-full">Active</div>
            </div>
          </div>

          {/* Details */}
          <div className="md:col-span-2">
            <div className="rounded-xl bg-white border border-gray-200 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Profile Details</h2>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">First Name</div>
                  <div className="text-gray-900">John</div>
                </div>
                <div>
                  <div className="text-gray-500">Last Name</div>
                  <div className="text-gray-900">Doe</div>
                </div>
                <div>
                  <div className="text-gray-500">Phone</div>
                  <div className="text-gray-900">+1 (555) 010-1234</div>
                </div>
                <div>
                  <div className="text-gray-500">Location</div>
                  <div className="text-gray-900">San Francisco, CA</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Two-column: subscription/security and connected accounts */}
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Connected accounts */}
            <div className="rounded-xl bg-white border border-gray-200 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Connected Accounts</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="inline-block w-6 h-6 rounded bg-gray-200" />
                    <div>
                      <div className="text-sm font-medium text-gray-900">Chase Bank</div>
                      <div className="text-xs text-gray-500">Checking •••• 1234</div>
                    </div>
                  </div>
                  <button className="text-xs text-purple-700 hover:underline">Manage</button>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="inline-block w-6 h-6 rounded bg-gray-200" />
                    <div>
                      <div className="text-sm font-medium text-gray-900">Bank of America</div>
                      <div className="text-xs text-gray-500">Savings •••• 9876</div>
                    </div>
                  </div>
                  <button className="text-xs text-purple-700 hover:underline">Manage</button>
                </div>
              </div>
            </div>

            {/* Recent activity */}
            <div className="rounded-xl bg-white border border-gray-200 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Recent Activity</h2>
              <div className="divide-y divide-gray-100 text-sm">
                <div className="py-3 flex items-center justify-between">
                  <div className="text-gray-700">Updated profile details</div>
                  <div className="text-gray-400 text-xs">2d ago</div>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <div className="text-gray-700">Connected Chase Bank</div>
                  <div className="text-gray-400 text-xs">1w ago</div>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <div className="text-gray-700">Enabled Split Engine</div>
                  <div className="text-gray-400 text-xs">3w ago</div>
                </div>
              </div>
            </div>
          </div>

          {/* Subscription & Security */}
          <div className="space-y-6">
            <div className="rounded-xl bg-white border border-gray-200 p-6">
              <h2 className="font-semibold text-gray-900 mb-2">Subscription</h2>
              <div className="text-sm text-gray-700">Plan: <span className="font-medium text-gray-900">Free</span></div>
              <div className="text-xs text-gray-500 mt-1">Upgrade to unlock AI autopilot and unlimited buckets.</div>
              <button className="mt-4 w-full rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold px-3 py-2">Upgrade</button>
            </div>
            <div className="rounded-xl bg-white border border-gray-200 p-6">
              <h2 className="font-semibold text-gray-900 mb-2">Security</h2>
              <div className="text-sm text-gray-700">2FA: <span className="font-medium text-gray-900">Enabled</span></div>
              <div className="text-sm text-gray-700 mt-1">Last Login: <span className="font-medium text-gray-900">Today, 09:24</span></div>
              <button className="mt-4 w-full rounded-lg border border-gray-200 text-gray-800 text-sm font-semibold px-3 py-2 hover:bg-gray-50">Manage Security</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


