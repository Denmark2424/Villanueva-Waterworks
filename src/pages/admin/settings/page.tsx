import { useState } from 'react';
import AdminSidebar from '../../../components/feature/AdminSidebar';
import { useAuth } from '../../../contexts/AuthContext';

const AdminSettingsPage = () => {
    const { user, updateProfile, updateCredentials } = useAuth();
    const [name, setName] = useState(user?.name || '');
    const [username, setUsername] = useState(user?.username || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Visibility toggles
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');

    const handleCancel = () => {
        setName(user?.name || '');
        setUsername(user?.username || '');
        setCurrentPassword('');
        setPassword('');
        setConfirmPassword('');
        setError('');
        setIsEditing(false);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        if (password && password !== confirmPassword) {
            setError('New passwords do not match');
            setSaving(false);
            return;
        }

        if (password && !currentPassword) {
            setError('Current password is required to set a new password');
            setSaving(false);
            return;
        }

        // 1. Update Profile (Full Name)
        await updateProfile({ name });

        // 2. Update Credentials (Username and/or Password)
        // If username changes or password is provided, call the RPC
        if (username !== user?.username || password.trim() !== '') {
            const result = await updateCredentials(
                username,
                currentPassword.trim() !== '' ? currentPassword : undefined,
                password.trim() !== '' ? password : undefined
            );

            if (!result.success) {
                setError(result.error || 'Failed to update credentials. Username might be taken or current password incorrect.');
                setSaving(false);
                return;
            }
        }

        setCurrentPassword('');
        setPassword(''); // Clear password field after successful update
        setConfirmPassword('');
        setIsEditing(false);
        setShowModal(true);
        setSaving(false);
    };

    return (
        <div className="flex bg-gray-50 h-screen overflow-hidden">
            <AdminSidebar />
            <div className="flex-1 ml-72 p-6 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200 shrink-0">
                    <div>
                        <h1 className="text-2xl font-bold text-ocean">Settings</h1>
                        <p className="text-gray-500 text-sm">Manage your admin preferences and profile</p>
                    </div>
                    {/* Edit button lives in the header when not editing */}
                    {!isEditing && (
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="px-4 py-2 bg-ocean text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2"
                        >
                            <i className="ri-edit-line"></i>
                            Edit Credentials
                        </button>
                    )}
                </div>

                {/* Alerts */}
                {error && (
                    <div className="mb-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 shrink-0">
                        <i className="ri-error-warning-line text-red-500"></i>
                        <p className="text-red-700 text-sm">{error}</p>
                    </div>
                )}

                {/* Main Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex-1 overflow-hidden">
                    <form onSubmit={handleSave} className="h-full flex flex-col">
                        <div className="p-4 border-b border-gray-100 shrink-0">
                            <h2 className="text-base font-semibold text-ocean">Profile Information</h2>
                            <p className="text-xs text-gray-400 mt-0.5">Update your account details and credentials</p>
                        </div>

                        {/* Form body — single column, half width */}
                        <div className="p-5 flex-1 overflow-y-auto">
                            <div className="flex flex-col gap-3 max-w-[50%]">
                                {/* Username */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Username</label>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        disabled={!isEditing}
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-aqua focus:border-transparent outline-none transition-all disabled:bg-gray-50 disabled:text-gray-500"
                                        placeholder="Enter username"
                                        required
                                    />
                                </div>

                                {/* Divider */}
                                <div className="border-t border-gray-100 pt-2">
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Change Password</p>

                                    {/* Current Password */}
                                    <div className="mb-3">
                                        <label className="block text-xs font-medium text-gray-600 mb-1">Current Password</label>
                                        <div className="relative">
                                            <input
                                                type={showCurrentPassword ? "text" : "password"}
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-aqua focus:border-transparent outline-none transition-all pr-10 disabled:bg-gray-50 disabled:text-gray-500"
                                                placeholder="Enter current password"
                                            />
                                            <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ocean transition-colors">
                                                <i className={showCurrentPassword ? "ri-eye-off-line" : "ri-eye-line"}></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* New Password */}
                                    <div className="mb-3">
                                        <label className="block text-xs font-medium text-gray-600 mb-1">New Password</label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-aqua focus:border-transparent outline-none transition-all pr-10 disabled:bg-gray-50 disabled:text-gray-500"
                                                placeholder="Enter new password"
                                            />
                                            <button type="button" onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ocean transition-colors">
                                                <i className={showPassword ? "ri-eye-off-line" : "ri-eye-line"}></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Confirm New Password */}
                                    <div>
                                        <label className="block text-xs font-medium text-gray-600 mb-1">Confirm New Password</label>
                                        <div className="relative">
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                disabled={!isEditing}
                                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-aqua focus:border-transparent outline-none transition-all pr-10 disabled:bg-gray-50 disabled:text-gray-500"
                                                placeholder="Retype new password"
                                            />
                                            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ocean transition-colors">
                                                <i className={showConfirmPassword ? "ri-eye-off-line" : "ri-eye-line"}></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Footer: action buttons shown only in edit mode */}
                        {isEditing && (
                            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    disabled={saving}
                                    className="px-5 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-100 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className={`px-5 py-2 text-sm bg-aqua text-white rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center gap-2 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {saving ? (
                                        <><i className="ri-loader-4-line animate-spin"></i>Saving...</>
                                    ) : (
                                        <><i className="ri-save-line"></i>Save Changes</>
                                    )}
                                </button>
                            </div>
                        )}
                    </form>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-xl text-center">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i className="ri-check-line text-4xl text-green-500"></i>
                        </div>
                        <h3 className="text-xl font-bold text-ocean mb-2">Settings Updated</h3>
                        <p className="text-gray-600 mb-6">Your admin preferences and profile details have been successfully changed.</p>
                        <button
                            onClick={() => setShowModal(false)}
                            className="w-full py-2.5 bg-aqua text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                        >
                            Okay
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminSettingsPage;

