import React from 'react';
import { Lock, X } from 'lucide-react';

export default function AdminModals({
  isPasswordModalOpen,
  setIsPasswordModalOpen,
  modalPasswordInput,
  setModalPasswordInput,
  onConfirmPasswordVerification,
  editingPayment,
  setEditingPayment,
  onSavePaymentEdit,
  editingSale,
  setEditingSale,
  onSaveSaleEdit
}) {
  return (
    <>
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-start sm:items-center justify-center z-50 p-4 pt-12 sm:pt-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-2xl w-full max-w-sm max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl border border-gray-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-sm text-gray-900 uppercase flex items-center">
                <Lock className="w-4 h-4 mr-1.5 text-amber-500" /> Mot de passe requis
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={onConfirmPasswordVerification} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Entrez votre mot de passe Admin :
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={modalPasswordInput}
                  onChange={(e) => setModalPasswordInput(e.target.value)}
                  className="w-full border p-3 rounded-xl text-sm font-bold tracking-widest bg-gray-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  autoFocus
                  required
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Les caractères sont masqués par sécurité.
                </p>
              </div>

              <div className="flex space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl uppercase tracking-wider"
                >
                  Déverrouiller
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingPayment && (
        <div className="fixed inset-0 bg-black/60 flex items-start sm:items-center justify-center z-50 p-4 pt-12 sm:pt-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-xl w-full max-w-md max-h-[85vh] overflow-y-auto space-y-4 shadow-xl border border-gray-200">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base text-gray-900">Modifier le Paiement</h3>
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={onSavePaymentEdit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Montant Payé
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editingPayment.paid}
                  onChange={(e) => setEditingPayment({ ...editingPayment, paid: e.target.value })}
                  className="w-full border p-2.5 text-sm rounded-lg font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Date du Paiement
                </label>
                <input
                  type="date"
                  value={editingPayment.date}
                  onChange={(e) => setEditingPayment({ ...editingPayment, date: e.target.value })}
                  className="w-full border p-2.5 text-xs rounded-lg"
                  required
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-xs text-blue-900 font-medium">
                La dette du client sera automatiquement ajustée selon la différence entre l'ancien
                et le nouveau montant.
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg uppercase tracking-wide"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingSale && (
        <div className="fixed inset-0 bg-black/60 flex items-start sm:items-center justify-center z-50 p-4 pt-12 sm:pt-4 overflow-y-auto">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-4 shadow-xl">
            <h3 className="font-black text-lg text-gray-900 border-b pb-2">
              Modifier les Quantités Achetées
            </h3>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {editingSale.items.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border"
                >
                  <div>
                    <p className="font-bold text-sm">{item.name}</p>
                    <p className="text-[10px] text-gray-500">
                      Prix unitaire: {item.price} | Batch: {item.batch}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <label className="text-xs font-bold text-gray-600">Qté:</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.5"
                      value={item.qty}
                      onChange={(e) => {
                        const newItems = [...editingSale.items];
                        const parsed = parseFloat(e.target.value);
                        newItems[index].qty = isNaN(parsed)
                          ? 0
                          : Math.round(parsed * 100) / 100;
                        setEditingSale({ ...editingSale, items: newItems });
                      }}
                      className="w-16 border p-1.5 text-center text-sm rounded-lg font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
              <p className="text-xs text-orange-800 font-bold leading-relaxed">
                Si vous réduisez la quantité, les articles seront automatiquement remis en stock. Si
                vous fixez la quantité à 0, l'article sera retiré. Les dettes de ce client
                seront recalculées.
              </p>
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg uppercase"
              >
                Annuler
              </button>
              <button
                type="submit"
                onClick={onSaveSaleEdit}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg uppercase tracking-wide"
              >
                Enregistrer & Ajuster
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}