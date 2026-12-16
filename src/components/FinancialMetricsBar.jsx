import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Layers, Pin, RotateCcw } from 'lucide-react';
import { getEffectiveBatchPrice } from '../utils/batchPricing';

const DEFAULT_METRICS_BATCH_KEY = 'akuDonDefaultMetricsBatch';

export default function FinancialMetricsBar({
  isFiguresHidden,
  products = [],
  customers = [],
  priceMap = {},
  totalInventoryCost: fallbackInventoryCost = 0,
  totalExpectedRevenue: fallbackExpectedRevenue = 0,
  totalPotentialRetail: fallbackPotentialRetail = 0,
  totalGoodsSoldCost: fallbackGoodsSoldCost = 0,
  totalSalesRevenue: fallbackSalesRevenue = 0,
  totalOutstandingDebt: fallbackOutstandingDebt = 0
}) {
  const [selectedBatch, setSelectedBatch] = useState(() => {
    try {
      const saved = localStorage.getItem(DEFAULT_METRICS_BATCH_KEY);
      return saved && saved.trim() ? saved.trim().toUpperCase() : 'ALL';
    } catch {
      return 'ALL';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DEFAULT_METRICS_BATCH_KEY, selectedBatch);
    } catch {
      // ignore storage quota errors
    }
  }, [selectedBatch]);

  const normalizeBatch = useCallback(
    (val) => String(val || '').trim().toUpperCase(),
    []
  );

  const getProductBatch = useCallback(
    (product) =>
      normalizeBatch(
        product?.batch_reference ?? product?.batchReference ?? product?.batch ?? ''
      ),
    [normalizeBatch]
  );

  // Extract all batches directly from inventory products (+ customer history & saved default)
  const availableBatches = useMemo(() => {
    const batchSet = new Set();

    (products || []).forEach((p) => {
      const b = getProductBatch(p);
      if (b) batchSet.add(b);
    });

    (customers || []).forEach((c) => {
      (c.history || []).forEach((h) => {
        const b = normalizeBatch(h?.batch);
        if (b && b !== 'CURRENT-BATCH') batchSet.add(b);
        if (Array.isArray(h?.items)) {
          h.items.forEach((it) => {
            const ib = normalizeBatch(it?.batch);
            if (ib && ib !== 'N/A') batchSet.add(ib);
          });
        }
      });
    });

    if (selectedBatch && selectedBatch !== 'ALL') {
      batchSet.add(normalizeBatch(selectedBatch));
    }

    return ['ALL', ...Array.from(batchSet)];
  }, [products, customers, selectedBatch, getProductBatch, normalizeBatch]);

  const getProductSoldQtyForBatch = useCallback(
    (product) => {
      const productIdStr = String(product.id);
      const productBatch = getProductBatch(product);
      const targetScope =
        selectedBatch === 'ALL' ? productBatch : normalizeBatch(selectedBatch);

      return (customers || []).reduce((acc, c) => {
        return (
          acc +
          (c.history || []).reduce((hAcc, h) => {
            if (h.type === 'Payment') return hAcc;

            if (Array.isArray(h.items) && h.items.length > 0) {
              const matchedSum = h.items.reduce((iAcc, item) => {
                const sameProduct =
                  String(item.productId) === productIdStr ||
                  (!item.productId &&
                    String(item.name || '').trim().toLowerCase() ===
                      String(product.name || '').trim().toLowerCase());
                const itemBatch = normalizeBatch(
                  item.batch || h.batch || productBatch
                );
                const batchOk =
                  selectedBatch === 'ALL'
                    ? !productBatch || itemBatch === productBatch
                    : itemBatch === targetScope;

                return sameProduct && batchOk
                  ? iAcc + (parseInt(item.qty, 10) || 0)
                  : iAcc;
              }, 0);
              return hAcc + matchedSum;
            }

            const sameLegacyProduct =
              String(h.product_id || h.productId) === productIdStr;
            const entryBatch = normalizeBatch(h.batch || productBatch);
            const batchOk =
              selectedBatch === 'ALL'
                ? !productBatch || entryBatch === productBatch
                : entryBatch === targetScope;

            return sameLegacyProduct && batchOk
              ? hAcc + (parseInt(h.qty, 10) || 1)
              : hAcc;
          }, 0)
        );
      }, 0);
    },
    [customers, selectedBatch, getProductBatch, normalizeBatch]
  );

  const metrics = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) {
      return {
        totalInventoryCost: fallbackInventoryCost,
        totalExpectedRevenue: fallbackExpectedRevenue,
        totalPotentialRetail: fallbackPotentialRetail,
        totalGoodsSoldCost: fallbackGoodsSoldCost,
        totalSalesRevenue: fallbackSalesRevenue,
        totalOutstandingDebt: fallbackOutstandingDebt
      };
    }

    const targetBatch = normalizeBatch(selectedBatch);
    const scopedProducts =
      selectedBatch === 'ALL'
        ? products
        : products.filter((p) => getProductBatch(p) === targetBatch);

    const inventoryCost = scopedProducts.reduce((acc, p) => {
      const soldQty = getProductSoldQtyForBatch(p);
      const initialQty =
        p.initial_quantity !== undefined &&
        p.initial_quantity !== null &&
        p.initial_quantity !== ''
          ? parseInt(p.initial_quantity, 10) || 0
          : (parseInt(p.quantity, 10) || 0) + soldQty;
      return acc + (parseFloat(p.cost_price) || 0) * initialQty;
    }, 0);

    const expectedRevenue = scopedProducts.reduce((acc, p) => {
      const soldQty = getProductSoldQtyForBatch(p);
      const initialQty =
        p.initial_quantity !== undefined &&
        p.initial_quantity !== null &&
        p.initial_quantity !== ''
          ? parseInt(p.initial_quantity, 10) || 0
          : (parseInt(p.quantity, 10) || 0) + soldQty;
      return acc + getEffectiveBatchPrice(p, priceMap) * initialQty;
    }, 0);

    const potentialRetail = scopedProducts
      .filter((p) => !p.is_archived || (parseInt(p.quantity, 10) || 0) > 0)
      .reduce(
        (acc, p) =>
          acc + getEffectiveBatchPrice(p, priceMap) * (parseInt(p.quantity, 10) || 0),
        0
      );

    const goodsSoldCost = scopedProducts.reduce((acc, p) => {
      const soldQty = getProductSoldQtyForBatch(p);
      return acc + (parseFloat(p.cost_price) || 0) * soldQty;
    }, 0);

    let salesRevenue = 0;
    let outstandingDebt = 0;

    if (selectedBatch === 'ALL') {
      salesRevenue = (customers || []).reduce(
        (acc, c) =>
          acc +
          (c.history || []).reduce(
            (hAcc, h) =>
              h.type === 'Payment' ? hAcc : hAcc + (parseFloat(h.total) || 0),
            0
          ),
        0
      );
      outstandingDebt = (customers || []).reduce(
        (acc, c) => acc + (parseFloat(c.totalDebt) || 0),
        0
      );
    } else {
      (customers || []).forEach((c) => {
        let batchSaleTotal = 0;
        let batchPaidTotal = 0;
        let batchPaymentsReconciled = 0;

        (c.history || []).forEach((h) => {
          const entryBatch = normalizeBatch(h.batch);
          if (h.type === 'Payment') {
            if (entryBatch === targetBatch) {
              batchPaymentsReconciled += parseFloat(h.paid) || 0;
            }
            return;
          }

          if (Array.isArray(h.items) && h.items.length > 0) {
            const matchingItems = h.items.filter(
              (item) => normalizeBatch(item.batch || h.batch) === targetBatch
            );
            if (matchingItems.length > 0) {
              const itemsSum = matchingItems.reduce(
                (s, it) =>
                  s + (parseFloat(it.price) || 0) * (parseInt(it.qty, 10) || 0),
                0
              );
              const fullSaleTotal = parseFloat(h.total) || itemsSum;
              const ratio =
                fullSaleTotal > 0 ? Math.min(1, itemsSum / fullSaleTotal) : 1;
              batchSaleTotal += itemsSum;
              batchPaidTotal += (parseFloat(h.paid) || 0) * ratio;
            }
          } else if (entryBatch === targetBatch) {
            batchSaleTotal += parseFloat(h.total) || 0;
            batchPaidTotal += parseFloat(h.paid) || 0;
          }
        });

        salesRevenue += batchSaleTotal;
        const batchRemaining = Math.max(
          0,
          batchSaleTotal - batchPaidTotal - batchPaymentsReconciled
        );
        outstandingDebt += batchRemaining;
      });
    }

    return {
      totalInventoryCost: inventoryCost,
      totalExpectedRevenue: expectedRevenue,
      totalPotentialRetail: potentialRetail,
      totalGoodsSoldCost: goodsSoldCost,
      totalSalesRevenue: salesRevenue,
      totalOutstandingDebt: outstandingDebt
    };
  }, [
    products,
    customers,
    priceMap,
    selectedBatch,
    normalizeBatch,
    getProductBatch,
    getProductSoldQtyForBatch,
    fallbackInventoryCost,
    fallbackExpectedRevenue,
    fallbackPotentialRetail,
    fallbackGoodsSoldCost,
    fallbackSalesRevenue,
    fallbackOutstandingDebt
  ]);

  const handleSelectBatch = (e) => {
    const next = normalizeBatch(e.target.value) || 'ALL';
    setSelectedBatch(next);
  };

  return (
    <div className="space-y-3">
      {/* Batch Selector & Persistent Default Indicator */}
      <div className="bg-white px-4 py-3 rounded-xl border border-gray-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <Layers className="w-4 h-4 text-[#f68b1e] shrink-0" />
          <span className="font-bold text-gray-700">Métriques Financières :</span>
          <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-800 border border-orange-200 font-extrabold px-2.5 py-0.5 rounded-lg text-[11px]">
            <Pin className="w-3 h-3" />
            {selectedBatch === 'ALL'
              ? 'Tous les Batches (Global)'
              : `Batch par défaut : ${selectedBatch}`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="metrics-batch-select"
            className="text-[11px] font-bold text-gray-500 whitespace-nowrap"
          >
            Choisir / Définir Batch :
          </label>
          <select
            id="metrics-batch-select"
            value={selectedBatch}
            onChange={handleSelectBatch}
            className="border border-gray-200 bg-gray-50 hover:bg-white text-gray-900 text-xs font-extrabold px-3 py-1.5 rounded-lg focus:outline-none focus:border-[#f68b1e]"
          >
            {availableBatches.map((b) => (
              <option key={b} value={b}>
                {b === 'ALL' ? 'Tout Afficher (Tous les Batches)' : b}
              </option>
            ))}
          </select>

          {selectedBatch !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedBatch('ALL')}
              title="Revenir à Tous les Batches"
              className="px-2.5 py-1.5 text-[11px] font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Tout</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Financial Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Total Achat Initial
          </p>
          <p className="text-sm sm:text-lg font-black text-gray-900 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalInventoryCost.toLocaleString()}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Valeur Vente {selectedBatch === 'ALL' ? 'Totale' : selectedBatch}
          </p>
          <p className="text-sm sm:text-lg font-black text-indigo-600 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalExpectedRevenue.toLocaleString()}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Valeur Stock Actuel
          </p>
          <p className="text-sm sm:text-lg font-black text-orange-600 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalPotentialRetail.toLocaleString()}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Coût March. Vendues
          </p>
          <p className="text-sm sm:text-lg font-black text-purple-600 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalGoodsSoldCost.toLocaleString()}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Total Ventes
          </p>
          <p className="text-sm sm:text-lg font-black text-blue-600 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalSalesRevenue.toLocaleString()}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-center sm:text-left">
          <p className="text-[10px] font-extrabold uppercase text-gray-400">
            Dettes Restantes
          </p>
          <p className="text-sm sm:text-lg font-black text-red-600 mt-1">
            {isFiguresHidden
              ? '••••••••'
              : `${metrics.totalOutstandingDebt.toLocaleString()}`}
          </p>
        </div>
      </div>
    </div>
  );
}