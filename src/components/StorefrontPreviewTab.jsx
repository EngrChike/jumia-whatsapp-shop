import React from 'react';
import { DEFAULT_PRODUCT_IMAGE, getEffectiveBatchPrice } from '../utils/batchPricing';

export default function StorefrontPreviewTab({ frontPageProducts, priceMap }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b gap-2">
        <div>
          <h3 className="font-black text-sm uppercase tracking-wide text-gray-900">
            Aperçu Front-Page (Catalogue Client — Prix Nouveau Batch Actif)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Les articles avec stock disponible (quantité {'>='} 1) affichent le prix du nouveau
            batch, y compris les unités restantes d'un lot précédent.
          </p>
        </div>
        <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
          {frontPageProducts.length} articles visibles
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {frontPageProducts.map((p) => {
          const currentDisplayPrice = getEffectiveBatchPrice(p, priceMap);
          return (
            <div
              key={p.id}
              className="border border-gray-200 rounded-xl p-4 bg-white flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
            >
              <div>
                <img
                  src={p.image_url || DEFAULT_PRODUCT_IMAGE}
                  alt={p.name}
                  className="w-full h-40 object-cover rounded-lg border mb-3"
                />
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="bg-orange-100 text-orange-800 font-bold px-2 py-0.5 rounded text-[10px]">
                    {p.batch_reference || 'BATCH'}
                  </span>
                  {p.is_archived && (
                    <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[10px]">
                      Reliquat Ancien Lot
                    </span>
                  )}
                </div>
                <h4 className="font-black text-sm text-gray-900 leading-tight">{p.name}</h4>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                  {p.description || 'Aucune description disponible.'}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center">
                <span className="font-black text-orange-600 text-sm">
                  {currentDisplayPrice.toLocaleString()}
                </span>
                <span className="text-[11px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded">
                  Stock: {p.quantity} pcs
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}