import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Pencil,
  Phone,
  Calendar,
  Bell,
  Lock,
  Tag,
  Plus,
  X,
  ShoppingBag,
  Calculator
} from 'lucide-react';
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
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [activeKeypadField, setActiveKeypadField] = useState(null); // 'qty' | 'paid' | null
  const [keypadTargetValue, setKeypadTargetValue] = useState('');

  const debtorsList = customers.filter((c) => c.totalDebt > 0);

  // Live calculation preview for the currently selected product & quantity
  const selectedProduct = products.find((p) => String(p.id) === String(cartProductId));
  const selectedUnitPrice = selectedProduct
    ? getEffectiveBatchPrice(selectedProduct, priceMap)
    : 0;
  const parsedCartQty = parseFloat(cartQty) || 0;
  const previewLineTotal = selectedUnitPrice * parsedCartQty;

  // Keep focused inputs scrolled into the visible area above mobile/tablet keypads
  const handleInputFocus = (e) => {
    setTimeout(() => {
      e.target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 250);
  };

  useEffect(() => {
    if (!isSaleModalOpen) {
      setActiveKeypadField(null);
      setKeypadTargetValue('');
    }
  }, [isSaleModalOpen]);

  const openInlineKeypad = (field) => {
    setActiveKeypadField(field);
    if (field === 'qty') {
      setKeypadTargetValue(String(cartQty ?? '1'));
    } else if (field === 'paid') {
      setKeypadTargetValue(String(ledgerForm.initialPaid ?? ''));
    }
  };

  const applyKeypadValue = (nextStr) => {
    setKeypadTargetValue(nextStr);
    if (activeKeypadField === 'qty') {
      setCartQty(nextStr === '' ? '1' : nextStr);
    } else if (activeKeypadField === 'paid') {
      setLedgerForm((prev) => ({ ...prev, initialPaid: nextStr }));
    }
  };

  const handleKeypadDigit = (digit) => {
    if (digit === '.' && keypadTargetValue.includes('.')) return;
    const base =
      keypadTargetValue === '0' && digit !== '.' ? '' : keypadTargetValue;
    applyKeypadValue(`${base}${digit}`);
  };

  const handleKeypadBackspace = () => {
    applyKeypadValue(keypadTargetValue.slice(0, -1));
  };

  const handleKeypadClear = () => {
    applyKeypadValue('');
  };

  const handleSaleSubmit = async (e) => {
    await onFinalizeSale(e);
    setActiveKeypadField(null);
    setKeypadTargetValue('');
  };

  return (
    <div className="space-y-6">
      {/* Trigger Bar + Live Summary Strip */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide text-gray-900">
            Ventes & Registre Clients (Prix Batch Actuel)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Ouvrez le formulaire en pop-up pour voir clairement vos sélections pendant la saisie.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {cartItems.length > 0 && (
            <span className="bg-orange-100 text-orange-800 text-xs font-extrabold px-3 py-1.5 rounded-lg">
              Panier: {cartItems.length} ({cartTotal.toLocaleString()})
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsSaleModalOpen(true)}
            className="bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-black px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#f68b1e]" />
            <span>Enregistrer une Vente</span>
          </button>
        </div>
      </div>

      {/* Debtors & Ledger Section */}
      <div className="space-y-6">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                  onFocus={handleInputFocus}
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
                  onFocus={handleInputFocus}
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                              inputMode="numeric"
                              placeholder="Montant du paiement"
                              value={paymentForm.customerId === c.id ? paymentForm.amount : ''}
                              onChange={(e) =>
                                setPaymentForm({ amount: e.target.value, customerId: c.id })
                              }
                              onFocus={handleInputFocus}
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

      {/* SALE POP-UP MODAL: Positioned upper-center with generous bottom clearance so keypad stays below */}
      {isSaleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-3 sm:pt-8 px-3 pb-48 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 text-white">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#f68b1e]" />
                <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide">
                  Enregistrer une Vente (Prix Batch Actuel)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSaleModalOpen(false)}
                className="text-gray-300 hover:text-white p-1 rounded-lg"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body with bottom breathing room above keyboard */}
            <div className="p-4 sm:p-5 max-h-[62dvh] overflow-y-auto pb-24">
              <form onSubmit={handleSaleSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] text-gray-500 font-bold uppercase block mb-1">
                    Sélectionner le Client (Existant ou Nouveau)
                  </label>
                  <select
                    value={ledgerForm.customerId}
                    onChange={(e) => setLedgerForm({ ...ledgerForm, customerId: e.target.value })}
                    className="w-full border p-2.5 text-xs rounded-lg bg-white font-semibold"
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
                  <div className="space-y-3 p-3 bg-gray-50 rounded-xl border">
                    <input
                      type="text"
                      placeholder="Nom du Client"
                      value={ledgerForm.newName}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, newName: e.target.value })}
                      onFocus={handleInputFocus}
                      className="w-full border p-2 text-xs rounded-lg bg-white"
                      required
                    />
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="Numéro de Téléphone"
                      value={ledgerForm.newPhone}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, newPhone: e.target.value })}
                      onFocus={handleInputFocus}
                      className="w-full border p-2 text-xs rounded-lg bg-white"
                      required
                    />
                  </div>
                )}

                <div className="bg-gray-50 p-3.5 rounded-xl border space-y-3">
                  <label className="text-[10px] text-gray-500 font-bold uppercase block">
                    Ajouter des articles (0.5 = Demi-carton / 6 pcs)
                  </label>

                  <div className="grid grid-cols-1 gap-2">
                    <select
                      value={cartProductId}
                      onChange={(e) => setCartProductId(e.target.value)}
                      className="w-full border p-2.5 text-xs rounded-lg bg-white font-medium"
                    >
                      <option value="">-- Choisir un produit en stock --</option>
                      {products
                        .filter((p) => (parseFloat(p.quantity) || 0) > 0)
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

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border rounded-lg bg-white pr-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0.5"
                          step="0.5"
                          placeholder="Qté"
                          value={cartQty}
                          onChange={(e) => setCartQty(e.target.value)}
                          onFocus={handleInputFocus}
                          className="w-16 p-2 text-xs text-center font-bold focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => openInlineKeypad('qty')}
                          title="Clavier numérique Qté"
                          className={`p-1.5 rounded ${
                            activeKeypadField === 'qty'
                              ? 'bg-orange-100 text-orange-700'
                              : 'text-gray-400 hover:text-gray-700'
                          }`}
                        >
                          <Calculator className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={onAddToCart}
                        className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2.5 px-3 rounded-lg uppercase"
                      >
                        + Ajouter
                      </button>
                    </div>

                    {/* LIVE PRICE × QUANTITY CALCULATION BOX */}
                    {selectedProduct && (
                      <div className="flex items-center justify-between px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg text-xs">
                        <span className="text-orange-900 font-semibold">
                          Calcul ({selectedUnitPrice.toLocaleString()} × {parsedCartQty}):
                        </span>
                        <span className="text-sm font-black text-orange-700">
                          {previewLineTotal.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>

                  {cartItems.length > 0 && (
                    <div className="mt-3 bg-white rounded-lg border overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[390px]">
                        <thead className="bg-gray-100 text-gray-500 font-bold border-b">
                          <tr>
                            <th className="p-2">Article (Batch)</th>
                            <th className="p-2 text-center">Qté</th>
                            <th className="p-2 text-right">Prix U.</th>
                            <th className="p-2 text-right">Total</th>
                            <th className="p-2 text-center">Act</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {cartItems.map((item, index) => {
                            const rowTotal =
                              (parseFloat(item.price) || 0) * (parseFloat(item.qty) || 0);
                            return (
                              <tr key={index}>
                                <td className="p-2 font-bold">
                                  <div>{item.name}</div>
                                  <span className="text-[10px] text-orange-600">{item.batch}</span>
                                </td>
                                <td className="p-2 text-center">
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    min="0.5"
                                    step="0.5"
                                    value={item.qty}
                                    onChange={(e) => onUpdateCartItemQty(index, e.target.value)}
                                    onFocus={handleInputFocus}
                                    className="w-14 border text-center p-1 rounded font-bold text-xs"
                                  />
                                </td>
                                <td className="p-2 text-right">
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    value={item.price}
                                    onChange={(e) => onUpdateCartItemPrice(index, e.target.value)}
                                    onFocus={handleInputFocus}
                                    className="w-20 border text-right p-1 rounded font-bold text-xs"
                                  />
                                </td>
                                <td className="p-2 text-right font-black text-orange-700 whitespace-nowrap">
                                  {rowTotal.toLocaleString()}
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
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] text-gray-500 font-bold uppercase block mb-1">
                    Montant Payé Initial
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="Montant payé"
                      value={ledgerForm.initialPaid}
                      onChange={(e) =>
                        setLedgerForm({ ...ledgerForm, initialPaid: e.target.value })
                      }
                      onFocus={handleInputFocus}
                      className="flex-1 border p-2.5 text-xs rounded-lg font-bold"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => openInlineKeypad('paid')}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                        activeKeypadField === 'paid'
                          ? 'bg-orange-100 border-orange-300 text-orange-800'
                          : 'bg-gray-50 border-gray-200 text-gray-700'
                      }`}
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Pavé</span>
                    </button>
                  </div>
                </div>

                {/* Optional On-Screen Keypad rendered cleanly below the inputs */}
                {activeKeypadField && (
                  <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-zinc-700">
                        Saisie {activeKeypadField === 'qty' ? 'Quantité' : 'Montant Payé'}:{' '}
                        <span className="text-orange-600 font-black">
                          {keypadTargetValue || '0'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveKeypadField(null)}
                        className="text-xs font-bold text-gray-500 hover:text-gray-900"
                      >
                        Fermer pavé
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handleKeypadDigit(digit)}
                          className="py-2 bg-white border border-gray-200 rounded-lg text-sm font-black text-gray-900 active:bg-orange-100"
                        >
                          {digit}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleKeypadDigit('.')}
                        className="py-2 bg-orange-50 border border-orange-200 rounded-lg text-sm font-black text-orange-700"
                      >
                        .
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadDigit('0')}
                        className="py-2 bg-white border border-gray-200 rounded-lg text-sm font-black text-gray-900 active:bg-orange-100"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        onClick={handleKeypadBackspace}
                        className="py-2 bg-gray-100 border border-gray-200 rounded-lg text-xs font-extrabold text-gray-700"
                      >
                        ← Retour
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleKeypadClear}
                      className="w-full py-1.5 bg-red-50 border border-red-200 rounded-lg text-xs font-extrabold text-red-600"
                    >
                      Effacer tout
                    </button>
                  </div>
                )}

                {cartItems.length > 0 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Panier:</span>
                      <span className="font-bold">{cartTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Montant Payé:</span>
                      <span className="font-bold text-green-600">
                        {paidAmount.toLocaleString()}
                      </span>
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
          </div>
        </div>
      )}
    </div>
  );
}