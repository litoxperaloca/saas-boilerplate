'use client';

export default function Settings() {
  return (
    <div className="bg-white shadow sm:rounded-lg max-w-3xl mx-auto">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900">Application Settings</h3>
        <div className="mt-2 max-w-xl text-sm text-gray-500">
          <p>Manage your account settings and preferences here.</p>
        </div>
        <div className="mt-5">
          <button
            type="button"
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:text-sm"
          >
            Delete account
          </button>
        </div>
      </div>
    </div>
  );
}
