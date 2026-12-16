import React from 'react';
import { Trash2, Pencil, Phone, Calendar, Bell, Lock, Tag } from 'lucide-react';
import { getEffectiveBatchPrice, getNextPaymentDate } from '../utils/batchPricing';

export default function CustomerLedgerTab({
  customers,
  products,
  priceMap,
  ledgerForm,
  setLedgerForm,
  cartItems,
  cartProductId,
  setCartProductId,
  cartQty,
  setCartQty,
  cartTotal,
  paidAmount,
  remainingDebt,
  onAddToCart,
  onRemoveFromCart,
  onUpdateCartItemQty,
  onUpdateCartItemPrice,
  onFinalizeSale,
  ledgerBatchFilter,
  setLedgerBatchFilter,
  ledgerBatches,
  editingCustomer,
  setEditingCustomer,
  onSaveCustomerEdit,
  unlockedCustomers,
  setUnlockedCustomers,
  onUnlockCustomer,
  paymentForm,
  setPaymentForm,
  onRecordPayment,
  onSetEditingSale,
  onDeleteSale,
  onSetEditingPayment,
  onDeletePayment
}) {
  const debtorsList = customers.filter((c) => c.totalDebt > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-fit space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700 pb-2 border-b">
          Enregistrer une Vente (Prix Batch Actuel)
        </h3>
        <form onSubmit={onFinalizeSale} className="space-y-4">
          <div>
            <label className="text-[10px] text-gray-400 font-bold block mb-1">
              Sélectionner le Client (Existant ou Nouveau)
            </label>
            <select
              value={ledgerForm.customerId}
              onChange={(e) => setLedgerForm({ ...ledgerForm, customerId: e.target.value })}
              className="w-full border p-2.5 text-xs rounded-lg"
              required
            >
              <option value="">-- Choisir un Client --</option>
              <option value="new">+ Enregistrer un Nouveau Client</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone || 'N/A'})
                </option>
              ))}
            </select>
          </div>
          {ledgerForm.customerId === 'new' && (
            <div className="space-y-3 p-3 bg-gray-50 rounded-lg border">
              <input
                type="text"
                placeholder="Nom du Client"
                value={ledgerForm.newName}
                onChange={(e) => setLedgerForm({ ...ledgerForm, newName: e.target.value })}
                className="w-full border p-2 text-xs rounded-lg bg-white"
                required
              />
              <input
                type="text"
                placeholder="Numéro de Téléphone"
                value={ledgerForm.newPhone}
                onChange={(e) => setLedgerForm({ ...ledgerForm, newPhone: e.target.value })}
                className="w-full border p-2 text-xs rounded-lg bg-white"
                required
              />
            </div>
          )}

          <div className="bg-gray-50 p-3.5 rounded-xl border space-y-3">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">
              Ajouter des articles (Nouveau Batch ou Reste Ancien Batch au Prix Actuel)
            </label>
            <div className="grid grid-cols-1 gap-2">
              <select
                value={cartProductId}
                onChange={(e) => setCartProductId(e.target.value)}
                className="w-full border p-2 text-xs rounded-lg bg-white"
              >
                <option value="">-- Choisir un produit en stock --</option>
                {products
                  .filter((p) => (parseInt(p.quantity, 10) || 0) > 0)
                  .map((p) => {
                    const activePrice = getEffectiveBatchPrice(p, priceMap);
                    return (
                      <option key={p.id} value={p.id}>
                        [{p.batch_reference}] {p.name} - {activePrice.toLocaleString()} (Stock:{' '}
                        {p.quantity})
                      </option>
                    );
                  })}
              </select>
              <div className="flex space-x-2">
                <input
                  type="number"
                  min="1"
                  placeholder="Qté"
                  value={cartQty}
                  onChange={(e) => setCartQty(e.target.value)}
                  className="w-20 border p-2 text-xs rounded-lg bg-white text-center font-bold"
                />
                <button
                  type="button"
                  onClick={onAddToCart}
                  className="flex-1 bg-orange-600 text-white text-xs font-bold py-2 px-3 rounded-lg uppercase"
                >
                  + Ajouter
                </button>
              </div>
            </div>

            {cartItems.length > 0 && (
              <div className="mt-3 bg-white rounded-lg border overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-100 text-gray-500 font-bold border-b">
                    <tr>
                      <th className="p-2">Article (Batch)</th>
                      <th className="p-2 text-center">Qté</th>
                      <th className="p-2 text-right">Prix U.</th>
                      <th className="p-2 text-center">Act</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {cartItems.map((item, index) => (
                      <tr key={index}>
                        <td className="p-2 font-bold">
                          <div>{item.name}</div>
                          <span className="text-[10px] text-orange-600">{item.batch}</span>
                        </td>
                        <td className="p-2 text-center">
                          <input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={(e) => onUpdateCartItemQty(index, e.target.value)}
                            className="w-12 border text-center p-1 rounded font-bold text-xs"
                          />
                        </td>
                        <td className="p-2 text-right">
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) => onUpdateCartItemPrice(index, e.target.value)}
                            className="w-20 border text-right p-1 rounded font-bold text-xs"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => onRemoveFromCart(index)}
                            className="text-red-500"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <label className="text-[10px] text-gray-400 font-bold block mb-1">
              Montant Payé Initial
            </label>
            <input
              type="number"
              placeholder="Montant payé"
              value={ledgerForm.initialPaid}
              onChange={(e) => setLedgerForm({ ...ledgerForm, initialPaid: e.target.value })}
              className="w-full border p-2.5 text-xs rounded-lg"
              required
            />
          </div>

          {cartItems.length > 0 && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs space-y-1">
              <div className="flex justify-between text-gray-600">
                <span>Total Panier:</span>
                <span className="font-bold">{cartTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Montant Payé:</span>
                <span className="font-bold text-green-600">{paidAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-orange-200 pt-1 text-orange-900 font-extrabold">
                <span>Ajouté à la Dette:</span>
                <span>{remainingDebt.toLocaleString()}</span>
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={cartItems.length === 0}
            className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white text-xs py-3 rounded-lg font-bold uppercase tracking-wider"
          >
            Terminer & Enregistrer
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 space-y-6">
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-amber-200">
            <h4 className="font-black text-xs uppercase tracking-wide text-amber-900 flex items-center">
              <Bell className="w-4 h-4 mr-1.5 text-amber-600 animate-bounce" /> Suivi des
              Débiteurs & Rappels de Paiement (+7 Jours)
            </h4>
            <span className="bg-amber-200 text-amber-900 font-bold px-2.5 py-0.5 rounded-full text-xs">
              {debtorsList.length} débiteur(s)
            </span>
          </div>
          {debtorsList.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {debtorsList.map((debtor) => (
                <div
                  key={debtor.id}
                  className="bg-white p-3 rounded-lg border border-amber-200 shadow-xs flex flex-col justify-between space-y-2"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-extrabold text-sm text-gray-900">{debtor.name}</p>
                      <p className="text-[11px] text-gray-500 flex items-center">
                        <Phone className="w-3 h-3 mr-1" /> {debtor.phone || 'N/A'}
                      </p>
                    </div>
                    <span className="text-xs font-black text-red-600 bg-red-50 px-2 py-0.5 rounded">
                      {debtor.totalDebt.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
                    <span className="text-gray-500 flex items-center font-semibold">
                      <Calendar className="w-3 h-3 mr-1 text-amber-600" /> Prochain Paiement:
                    </span>
                    <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                      {getNextPaymentDate(debtor)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-amber-700 italic">
              Aucun client n'a de dette en cours. Tout est réglé !
            </p>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
            <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-orange-600" />
              <span>Registre Clients par Batch & Historique</span>
            </h3>
            <select
              value={ledgerBatchFilter}
              onChange={(e) => setLedgerBatchFilter(e.target.value)}
              className="border p-1.5 text-xs rounded-lg bg-gray-50 font-bold"
            >
              {ledgerBatches.map((b) => (
                <option key={b} value={b}>
                  {b === 'ALL' ? 'Tous les Batches' : `Batch: ${b}`}
                </option>
              ))}
            </select>
          </div>

          {editingCustomer && (
            <form
              onSubmit={onSaveCustomerEdit}
              className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-xs text-blue-900 uppercase">Modifier Client</h4>
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="text-gray-400 hover:text-red-500 text-xs"
                >
                  Annuler
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={editingCustomer.name}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, name: e.target.value })
                  }
                  className="border p-2 text-xs rounded bg-white"
                  required
                  placeholder="Nom"
                />
                <input
                  type="text"
                  value={editingCustomer.phone}
                  onChange={(e) =>
                    setEditingCustomer({ ...editingCustomer, phone: e.target.value })
                  }
                  className="border p-2 text-xs rounded bg-white"
                  required
                  placeholder="Téléphone"
                />
              </div>
              <button
                type="submit"
                className="bg-blue-600 text-white text-xs px-4 py-1.5 rounded font-bold"
              >
                Mettre à jour
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customers.map((c) => {
              const isUnlocked = unlockedCustomers[c.id];
              const visibleHistory =
                ledgerBatchFilter === 'ALL'
                  ? c.history
                  : (c.history || []).filter(
                      (h) => String(h.batch || '').toUpperCase() === ledgerBatchFilter.toUpperCase()
                    );

              return (
                <div
                  key={c.id}
                  className="border rounded-xl p-4 bg-gray-50 flex flex-col justify-between space-y-3 relative"
                >
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-black text-sm text-gray-900">{c.name}</h4>
                        <p className="text-[11px] text-gray-500 flex items-center mt-0.5">
                          <Phone className="w-3 h-3 mr-1" /> {c.phone || 'Pas de téléphone'}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingCustomer(c)}
                          className="text-gray-400 hover:text-blue-600"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            c.totalDebt > 0
                              ? 'bg-red-100 text-red-600'
                              : 'bg-green-100 text-green-600'
                          }`}
                        >
                          Dette: {isUnlocked ? `${c.totalDebt.toLocaleString()}` : '••••••••'}
                        </span>
                      </div>
                    </div>

                    {!isUnlocked ? (
                      <div className="my-3 p-4 bg-zinc-900/5 border border-dashed border-zinc-300 rounded-lg text-center space-y-2">
                        <p className="text-xs text-zinc-600 font-medium">
                          Les détails et l'historique de ce client sont masqués par sécurité.
                        </p>
                        <button
                          type="button"
                          onClick={() => onUnlockCustomer(c.id)}
                          className="inline-flex items-center space-x-1.5 bg-zinc-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Voir les détails (Mot de passe admin requis)</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {c.totalDebt > 0 && (
                          <form
                            onSubmit={(e) => onRecordPayment(e, c.id, c.totalDebt)}
                            className="mt-3 flex space-x-2"
                          >
                            <input
                              type="number"
                              placeholder="Montant du paiement"
                              value={paymentForm.customerId === c.id ? paymentForm.amount : ''}
                              onChange={(e) =>
                                setPaymentForm({ amount: e.target.value, customerId: c.id })
                              }
                              className="w-full border p-1.5 text-xs rounded bg-white"
                              required
                            />
                            <button
                              type="submit"
                              className="bg-green-600 text-white text-[10px] px-3 rounded font-bold whitespace-nowrap"
                            >
                              Régler Dette
                            </button>
                          </form>
                        )}

                        <div className="pt-2 border-t mt-3">
                          <div className="flex justify-between items-center mb-1">
                            <p className="text-[10px] font-bold text-gray-400">
                              HISTORIQUE ({ledgerBatchFilter}):
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setUnlockedCustomers((prev) => ({ ...prev, [c.id]: false }))
                              }
                              className="text-[10px] text-blue-600 hover:underline"
                            >
                              Verrouiller à nouveau
                            </button>
                          </div>
                          <ul className="text-[10px] space-y-1.5 text-gray-600 max-h-44 overflow-y-auto pr-1">
                            {visibleHistory.map((h, i) => (
                              <li
                                key={h.id || i}
                                className="bg-white p-2.5 rounded border border-gray-100 flex flex-col space-y-1.5 shadow-sm"
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <span className="font-bold text-gray-700">{h.date}</span>
                                    <p className="text-gray-600 mt-0.5">
                                      {h.goods}{' '}
                                      <span className="text-orange-600 font-bold">
                                        ({h.batch || h.type})
                                      </span>
                                    </p>
                                  </div>
                                  <div className="text-right whitespace-nowrap ml-2">
                                    {h.type !== 'Payment' && (
                                      <div>
                                        Total:{' '}
                                        <span className="font-bold">
                                          {h.total?.toLocaleString()}
                                        </span>
                                      </div>
                                    )}
                                    <div>
                                      Payé:{' '}
                                      <span className="text-green-600 font-bold">
                                        {h.paid?.toLocaleString()}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {h.type === 'Sale' && h.items && h.items.length > 0 && (
                                  <div className="flex space-x-3 pt-1.5 border-t border-gray-50 mt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSetEditingSale({
                                          ...h,
                                          customerId: c.id,
                                          originalItems: JSON.parse(JSON.stringify(h.items))
                                        })
                                      }
                                      className="text-blue-500 hover:text-blue-700 font-bold flex items-center"
                                    >
                                      <Pencil className="w-3 h-3 mr-1" /> Modifier
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteSale(c.id, h)}
                                      className="text-red-500 hover:text-red-700 font-bold flex items-center"
                                    >
                                      <Trash2 className="w-3 h-3 mr-1" /> Annuler Vente
                                    </button>
                                  </div>
                                )}

                                {h.type === 'Payment' && (
                                  <div className="flex space-x-3 pt-1.5 border-t border-gray-50 mt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSetEditingPayment({
                                          id: h.id,
                                          customerId: c.id,
                                          date: h.date || new Date().toISOString().split('T')[0],
                                          paid: h.paid || 0,
                                          originalPaid: h.paid || 0
                                        })
                                      }
                                      className="text-blue-500 hover:text-blue-700 font-bold flex items-center"
                                    >
                                      <Pencil className="w-3 h-3 mr-1" /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePayment(c.id, h)}
                                      className="text-red-500 hover:text-red-700 font-bold flex items-center"
                                    >
                                      <Trash2 className="w-3 h-3 mr-1" /> Delete
                                    </button>
                                  </div>
                                )}
                              </li>
                            ))}
                            {visibleHistory.length === 0 && (
                              <li className="text-gray-400 italic py-2 text-center">
                                Aucune transaction pour ce filtre de batch.
                              </li>
                            )}
                          </ul>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {customers.length === 0 && (
              <div className="col-span-full text-center py-12 text-gray-400 text-xs bg-gray-50 rounded-xl border border-dashed border-gray-200">
                Aucun client enregistré.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}