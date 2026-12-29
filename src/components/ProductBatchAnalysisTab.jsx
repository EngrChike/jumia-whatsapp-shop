import React, { useState, useMemo } from 'react';
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Users,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { DEFAULT_PRODUCT_IMAGE, getEffectiveBatchPrice } from '../utils/batchPricing';

// Helper to cleanly parse decimal quantities (0.5, 1.5, 6.5, etc.) without float errors
const parseQty = (val) => {
  const num = parseFloat(val);
  return isNaN(num) ? 0 : Math.round(num * 100) / 100;
};

export default function ProductBatchAnalysisTab({
  products = [],
  customers = [],
  priceMap = {},
  isFiguresHidden = false
}) {
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'DISCREPANCY' | 'SOLD_OUT' | 'IN_STOCK'
  const [expandedProductId, setExpandedProductId] = useState(null);

  const uniqueBatches = useMemo(() => {
    const set = new Set(products.map((p) => p.batch_reference).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [products]);

  const analysisRows = useMemo(() => {
    return products.map((product) => {
      const productIdStr = String(product.id);
      const productBatch = product.batch_reference || 'N/A';

      // Aggregate sales & buyers matching this product (and batch when specified on the sale item)
      const buyerMap = new Map();
      let totalSold = 0;
      let totalSalesValue = 0;

      for (const customer of customers) {
        for (const entry of customer.history || []) {
          if (entry.type === 'Payment') continue;

          let matchedQty = 0;
          let matchedAmount = 0;
          let matchedBatch = entry.batch || productBatch;

          if (Array.isArray(entry.items) && entry.items.length > 0) {
            for (const item of entry.items) {
              const sameProduct =
                String(item.productId) === productIdStr ||
                (!item.productId &&
                  String(item.name || '').trim().toLowerCase() ===
                    String(product.name || '').trim().toLowerCase());
              const sameBatch =
                !item.batch ||
                String(item.batch).trim().toUpperCase() ===
                  String(productBatch).trim().toUpperCase();

              if (sameProduct && sameBatch) {
                const qty = parseQty(item.qty);
                const unitPrice = parseFloat(item.price) || 0;
                matchedQty = parseQty(matchedQty + qty);
                matchedAmount += qty * unitPrice;
                if (item.batch) matchedBatch = item.batch;
              }
            }
          } else if (
            String(entry.product_id || entry.productId) === productIdStr &&
            (!entry.batch ||
              String(entry.batch).trim().toUpperCase() ===
                String(productBatch).trim().toUpperCase())
          ) {
            matchedQty = parseQty(entry.qty);
            matchedAmount = parseFloat(entry.total) || 0;
          }

          if (matchedQty > 0) {
            totalSold = parseQty(totalSold + matchedQty);
            totalSalesValue += matchedAmount;

            const existingBuyer = buyerMap.get(customer.id) || {
              customerId: customer.id,
              name: customer.name || 'Client',
              phone: customer.phone || 'N/A',
              qtyBought: 0,
              amountBought: 0,
              batches: new Set(),
              lastDate: entry.date || ''
            };

            existingBuyer.qtyBought = parseQty(existingBuyer.qtyBought + matchedQty);
            existingBuyer.amountBought += matchedAmount;
            existingBuyer.batches.add(matchedBatch);
            if (entry.date && entry.date > existingBuyer.lastDate) {
              existingBuyer.lastDate = entry.date;
            }
            buyerMap.set(customer.id, existingBuyer);
          }
        }
      }

      const actualRemaining = Math.max(0, parseQty(product.quantity));
      const rawInitial =
        product.initial_quantity !== undefined &&
        product.initial_quantity !== null &&
        product.initial_quantity !== ''
          ? parseQty(product.initial_quantity)
          : null;

      // If initial_quantity is set, expected remaining is initial_quantity - totalSold.
      // Otherwise infer initial entry as actualRemaining + totalSold.
      const initialEntry =
        rawInitial !== null
          ? Math.max(0, rawInitial)
          : parseQty(actualRemaining + totalSold);
      const expectedRemaining = Math.max(0, parseQty(initialEntry - totalSold));

      // Positive variance means actual stock is LESS than (initial - sold) -> potential missing/unlogged stock
      const missingOrVariance = parseQty(expectedRemaining - actualRemaining);
      const hasDiscrepancy = missingOrVariance !== 0;

      const buyers = Array.from(buyerMap.values())
        .map((b) => ({
          ...b,
          batches: Array.from(b.batches)
        }))
        .sort((a, b) => b.qtyBought - a.qtyBought);

      const topBuyer = buyers[0] || null;
      const effectivePrice = getEffectiveBatchPrice(product, priceMap);

      return {
        id: product.id,
        name: product.name,
        batch: productBatch,
        image_url: product.image_url || DEFAULT_PRODUCT_IMAGE,
        isArchived: Boolean(product.is_archived),
        initialEntry,
        totalSold,
        expectedRemaining,
        actualRemaining,
        missingOrVariance,
        hasDiscrepancy,
        totalSalesValue,
        effectivePrice,
        buyers,
        topBuyer
      };
    });
  }, [products, customers, priceMap]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analysisRows.filter((row) => {
      const batchMatch =
        selectedBatch === 'ALL' ||
        String(row.batch).trim().toUpperCase() === String(selectedBatch).trim().toUpperCase();

      const searchMatch =
        !q ||
        row.name.toLowerCase().includes(q) ||
        row.batch.toLowerCase().includes(q) ||
        row.buyers.some((b) => b.name.toLowerCase().includes(q));

      const statusMatch =
        statusFilter === 'ALL' ||
        (statusFilter === 'DISCREPANCY' && row.hasDiscrepancy) ||
        (statusFilter === 'SOLD_OUT' && row.actualRemaining === 0) ||
        (statusFilter === 'IN_STOCK' && row.actualRemaining > 0);

      return batchMatch && searchMatch && statusMatch;
    });
  }, [analysisRows, selectedBatch, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => {
        acc.initial = parseQty(acc.initial + r.initialEntry);
        acc.sold = parseQty(acc.sold + r.totalSold);
        acc.remaining = parseQty(acc.remaining + r.actualRemaining);
        acc.salesValue += r.totalSalesValue;
        if (r.hasDiscrepancy) acc.discrepancyCount += 1;
        if (r.missingOrVariance > 0) {
          acc.missingUnits = parseQty(acc.missingUnits + r.missingOrVariance);
        }
        return acc;
      },
      {
        initial: 0,
        sold: 0,
        remaining: 0,
        salesValue: 0,
        discrepancyCount: 0,
        missingUnits: 0
      }
    );
  }, [filteredRows]);

  const toggleExpand = (id) => {
    setExpandedProductId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary for Filtered Batch/Products */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">Entrée Stock Initial</p>
          <p className="text-base sm:text-lg font-black text-gray-900 mt-1">
            {summary.initial.toLocaleString()} <span className="text-xs font-bold">pcs</span>
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">Total Vendu</p>
          <p className="text-base sm:text-lg font-black text-blue-600 mt-1">
            {summary.sold.toLocaleString()} <span className="text-xs font-bold">pcs</span>
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">Stock Restant Réel</p>
          <p className="text-base sm:text-lg font-black text-orange-600 mt-1">
            {summary.remaining.toLocaleString()} <span className="text-xs font-bold">pcs</span>
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">Écarts / Manquants</p>
          <p
            className={`text-base sm:text-lg font-black mt-1 ${
              summary.discrepancyCount > 0 ? 'text-red-600' : 'text-green-600'
            }`}
          >
            {summary.discrepancyCount} article(s)
            {summary.missingUnits > 0 ? ` (-${summary.missingUnits})` : ''}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs col-span-2 md:col-span-1">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">Valeur Ventes (Batch)</p>
          <p className="text-base sm:text-lg font-black text-emerald-700 mt-1">
            {isFiguresHidden ? '••••••••' : summary.salesValue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters & Audit Table */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b">
          <div>
            <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide text-gray-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#f68b1e]" />
              <span>Analyse Produit par Batch, Clients Acheteurs & Contrôle Stock</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Suivi de l'entrée en stock jusqu'à l'épuisement, meilleurs acheteurs par
              article et vérification des écarts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Produit, batch ou client..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs border rounded-lg bg-gray-50 focus:bg-white"
              />
            </div>

            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="border px-2.5 py-1.5 text-xs rounded-lg bg-gray-50 font-bold"
            >
              {uniqueBatches.map((b) => (
                <option key={b} value={b}>
                  {b === 'ALL' ? 'Tous les Batches' : `Batch: ${b}`}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border px-2.5 py-1.5 text-xs rounded-lg bg-gray-50 font-bold"
            >
              <option value="ALL">Tous les Statuts</option>
              <option value="DISCREPANCY">Écarts Stock Uniquement</option>
              <option value="IN_STOCK">En Stock ({'>'} 0)</option>
              <option value="SOLD_OUT">Épuisé (0)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[880px]">
            <thead>
              <tr className="bg-gray-50 text-gray-500 font-bold border-b">
                <th className="p-2.5">Produit & Batch</th>
                <th className="p-2.5 text-center">Entrée</th>
                <th className="p-2.5 text-center">Vendu</th>
                <th className="p-2.5 text-center">Attendu / Réel</th>
                <th className="p-2.5 text-center">Contrôle Stock</th>
                <th className="p-2.5">Top Client (Acheteur)</th>
                <th className="p-2.5 text-right">Détails Clients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRows.map((row) => {
                const isExpanded = expandedProductId === row.id;
                return (
                  <React.Fragment key={row.id}>
                    <tr
                      className={`hover:bg-gray-50/70 ${
                        row.hasDiscrepancy ? 'bg-red-50/30' : ''
                      }`}
                    >
                      <td className="p-2.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={row.image_url}
                            alt={row.name}
                            className="w-10 h-10 object-cover rounded-lg border shrink-0"
                          />
                          <div>
                            <div className="font-extrabold text-gray-900">{row.name}</div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="bg-orange-100 text-orange-800 font-bold px-2 py-0.5 rounded text-[10px]">
                                {row.batch}
                              </span>
                              {row.isArchived && (
                                <span className="bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded text-[10px]">
                                  Archivé
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-2.5 text-center font-bold text-gray-700">
                        {row.initialEntry}
                      </td>

                      <td className="p-2.5 text-center font-black text-blue-600">
                        {row.totalSold}
                      </td>

                      <td className="p-2.5 text-center">
                        <span className="font-black text-orange-600">{row.actualRemaining}</span>
                        <span className="text-gray-400"> / {row.expectedRemaining}</span>
                      </td>

                      <td className="p-2.5 text-center">
                        {row.hasDiscrepancy ? (
                          <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 font-extrabold px-2 py-0.5 rounded text-[10px]">
                            <AlertTriangle className="w-3 h-3" />
                            {row.missingOrVariance > 0
                              ? `Manquant: ${row.missingOrVariance}`
                              : `Surplus: ${Math.abs(row.missingOrVariance)}`}
                          </span>
                        ) : row.actualRemaining === 0 ? (
                          <span className="inline-flex items-center gap-1 bg-gray-200 text-gray-700 font-bold px-2 py-0.5 rounded text-[10px]">
                            Épuisé
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded text-[10px]">
                            <CheckCircle2 className="w-3 h-3" /> OK
                          </span>
                        )}
                      </td>

                      <td className="p-2.5">
                        {row.topBuyer ? (
                          <div>
                            <div className="font-bold text-gray-900">{row.topBuyer.name}</div>
                            <div className="text-[10px] text-gray-500">
                              {row.topBuyer.qtyBought} pcs achetées
                              {!isFiguresHidden &&
                                ` • ${row.topBuyer.amountBought.toLocaleString()}`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Aucune vente</span>
                        )}
                      </td>

                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleExpand(row.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-[11px]"
                        >
                          <Users className="w-3.5 h-3.5 text-orange-600" />
                          <span>Clients ({row.buyers.length})</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-orange-50/30">
                        <td colSpan={7} className="p-4">
                          <div className="bg-white rounded-xl border border-orange-200 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <h4 className="font-black text-xs uppercase text-gray-800">
                                Clients ayant acheté: {row.name} ({row.batch})
                              </h4>
                              <span className="text-[11px] font-bold text-gray-500">
                                Total vendu: {row.totalSold} pcs | Reste: {row.actualRemaining} pcs
                              </span>
                            </div>

                            {row.buyers.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {row.buyers.map((buyer) => (
                                  <div
                                    key={buyer.customerId}
                                    className="border rounded-lg p-2.5 bg-gray-50 flex items-center justify-between"
                                  >
                                    <div>
                                      <p className="font-extrabold text-xs text-gray-900">
                                        {buyer.name}
                                      </p>
                                      <p className="text-[10px] text-gray-500">
                                        {buyer.phone} • Batch: {buyer.batches.join(', ')}
                                      </p>
                                    </div>
                                    <div className="text-right">
                                      <span className="inline-block bg-blue-100 text-blue-800 font-black px-2 py-0.5 rounded text-[11px]">
                                        {buyer.qtyBought} pcs
                                      </span>
                                      {!isFiguresHidden && (
                                        <p className="text-[10px] font-bold text-gray-700 mt-0.5">
                                          {buyer.amountBought.toLocaleString()}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 italic">
                                Aucun client enregistré pour cet article dans ce lot.
                              </p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400 italic">
                    Aucun produit trouvé pour ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}