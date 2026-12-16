import React from 'react';

export default function AdminAuthScreen({
  adminEmail,
  setAdminEmail,
  adminPassword,
  setAdminPassword,
  authError,
  authLoading,
  onLogin
}) {
  return (
    <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="text-center mb-5">
          <h2 className="text-lg font-bold text-gray-900">Connexion Admin</h2>
          <p className="text-xs text-gray-500 mt-1">AkuDon Cosmetics Ventures - Admin Portal</p>
          {authError && (
            <p className="text-red-500 text-xs mt-2 font-medium bg-red-50 p-2 rounded-lg">
              {authError}
            </p>
          )}
        </div>
        <form onSubmit={onLogin} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
              Adresse Email
            </label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs"
              required
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs"
              required
            />
          </div>
          <button
            type="submit"
            disabled={authLoading}
            className="w-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold py-2.5 rounded-xl uppercase tracking-wider"
          >
            {authLoading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}