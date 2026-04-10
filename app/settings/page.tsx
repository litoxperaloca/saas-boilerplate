export default function Settings() {
  return (
    <div className="bg-white shadow sm:rounded-lg max-w-3xl mx-auto p-6">
      <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Settings</h3>
      <p className="text-sm text-gray-500 mb-6">Manage your account settings and preferences.</p>
      
      <div className="space-y-6">
        <div>
          <h4 className="text-md font-medium text-gray-900">Notifications</h4>
          <div className="mt-2 space-y-4">
            <div className="flex items-start">
              <div className="flex items-center h-5">
                <input id="comments" name="comments" type="checkbox" className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded" defaultChecked />
              </div>
              <div className="ml-3 text-sm">
                <label htmlFor="comments" className="font-medium text-gray-700">Email notifications</label>
                <p className="text-gray-500">Get notified when someone posts a comment on a posting.</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="pt-6 border-t border-gray-200">
          <h4 className="text-md font-medium text-gray-900">Security</h4>
          <p className="text-sm text-gray-500 mt-1">Update your password and secure your account.</p>
          <button className="mt-3 bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            Change Password
          </button>
        </div>
      </div>
    </div>
  );
}
