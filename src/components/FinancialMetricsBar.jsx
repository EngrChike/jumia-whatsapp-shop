import React from 'react';

export default function FinancialMetricsBar({
  isFiguresHidden,
  totalInventoryCost,
  totalExpectedRevenue,
  totalPotentialRetail,
  totalGoodsSoldCost,
  totalSalesRevenue,
  totalOutstandingDebt
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Total Achat Initial</p>
        <p className="text-sm sm:text-lg font-black text-gray-900 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalInventoryCost.toLocaleString()}`}
        </p>
      </div>
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Valeur Vente Batch Actuel</p>
        <p className="text-sm sm:text-lg font-black text-indigo-600 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalExpectedRevenue.toLocaleString()}`}
        </p>
      </div>
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Valeur Stock Actuel</p>
        <p className="text-sm sm:text-lg font-black text-orange-600 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalPotentialRetail.toLocaleString()}`}
        </p>
      </div>
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Coût March. Vendues</p>
        <p className="text-sm sm:text-lg font-black text-purple-600 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalGoodsSoldCost.toLocaleString()}`}
        </p>
      </div>
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Total Ventes</p>
        <p className="text-sm sm:text-lg font-black text-blue-600 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalSalesRevenue.toLocaleString()}`}
        </p>
      </div>
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase text-gray-400">Dettes Restantes</p>
        <p className="text-sm sm:text-lg font-black text-red-600 mt-1">
          {isFiguresHidden ? '••••••••' : `${totalOutstandingDebt.toLocaleString()}`}
        </p>
      </div>
    </div>
  );
}