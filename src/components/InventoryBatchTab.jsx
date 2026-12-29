import React from 'react';
import {
  Trash2,
  Pencil,
  X,
  Layers,
  Archive,
  RotateCcw,
  FileImage,
  Plus,
  CheckCircle2
} from 'lucide-react';
import { DEFAULT_PRODUCT_IMAGE, getEffectiveBatchPrice } from '../utils/batchPricing';

export default function InventoryBatchTab({
  invoiceFile,
  invoicePreviewUrl,
  invoiceBatchCode,
  setInvoiceBatchCode,
  oldBatchToArchive,
  setOldBatchToArchive,
  invoiceTextLines,
  setInvoiceTextLines,
  stagedBatchItems,
  publishingBatch,
  onInvoiceFileChange,
  onLoadSampleInvoice,
  onParseInvoiceLines,
  onAddBlankStagedRow,
  onUpdateStagedRow,
  onRemoveStagedRow,
  onPublishNewBatch,
  editingProduct,
  name,
  setName,
  price,
  setPrice,
  costPrice,
  setCostPrice,
  quantity,
  setQuantity,
  initialQuantity,
  setInitialQuantity,
  description,
  setDescription,
  batch,
  setBatch,
  setImageFile,
  uploading,
  onSaveProduct,
  onStartEditProduct,
  onCancelEditProduct,
  onUpdateStockVolume,
  onArchiveProduct,
  showArchived,
  setShowArchived,
  selectedBatchFilter,
  setSelectedBatchFilter,
  uniqueBatches,
  filteredProducts,
  priceMap
}) {
  return (
    <div className="space-y-6">
      {/* JPG INVOICE UPLOAD & NEW BATCH BUILDER */}
      <div className="bg-white p-5 rounded-xl border border-orange-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b">
          <div>
            <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide text-gray-900 flex items-center">
              <FileImage className="w-4 h-4 mr-2 text-[#f68b1e]" />
              Nouveau Batch via Facture JPG (Ex: BATCH-B)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Importez la photo JPG de la facture, modifiez les prix ou textes, conservez les noms d'articles, et publiez en gardant l'ancien lot séparé.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadSampleInvoice}
              className="px-3 py-1.5 text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200 rounded-lg hover:bg-orange-100"
            >
              Charger Lignes Facture JPG
            </button>
            <button
              type="button"
              onClick={onAddBlankStagedRow}
              className="px-3 py-1.5 text-xs font-bold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> <span>Ajouter Ligne</span>
            </button>
          </div>
        </div>

        <form onSubmit={onPublishNewBatch} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                1. Fichier Facture (JPG)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,image/jpeg"
                onChange={onInvoiceFileChange}
                className="w-full border p-2 text-xs rounded-lg bg-gray-50"
              />
              {invoicePreviewUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={invoicePreviewUrl}
                    alt="Aperçu facture JPG"
                    className="w-12 h-12 object-cover rounded-lg border"
                  />
                  <span className="text-[11px] font-bold text-green-700 truncate">
                    {invoiceFile?.name}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                2. Code Nouveau Batch
              </label>
              <input
                type="text"
                value={invoiceBatchCode}
                onChange={(e) => setInvoiceBatchCode(e.target.value)}
                placeholder="BATCH-B"
                className="w-full border p-2.5 text-xs font-black uppercase rounded-lg"
                required
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                3. Archivage Ancien Batch
              </label>
              <select
                value={oldBatchToArchive}
                onChange={(e) => setOldBatchToArchive(e.target.value)}
                className="w-full border p-2.5 text-xs font-bold rounded-lg bg-gray-50"
              >
                <option value="ALL_ACTIVE">Archiver anciens lots actifs (garder séparés)</option>
                <option value="NONE">Ne pas archiver (garder actifs)</option>
                {uniqueBatches
                  .filter((b) => b !== 'ALL')
                  .map((b) => (
                    <option key={b} value={b}>
                      Archiver uniquement {b}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={publishingBatch || stagedBatchItems.length === 0}
                className="w-full bg-zinc-950 hover:bg-zinc-800 disabled:bg-gray-300 text-white text-xs font-black py-2.5 px-4 rounded-lg uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#f68b1e]" />
                <span>
                  {publishingBatch
                    ? 'Mise à jour...'
                    : `Update & Publier (${invoiceBatchCode.trim().toUpperCase() || 'BATCH-B'})`}
                </span>
              </button>
            </div>
          </div>

          <div className="bg-gray-50 p-3 rounded-xl border space-y-2">
            <label className="text-[10px] font-bold uppercase text-gray-500 block">
              Ajout Rapide par Lignes (Format: Nom Produit | Qté | Prix Achat | Prix Vente | Texte/Description)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={invoiceTextLines}
                onChange={(e) => setInvoiceTextLines(e.target.value)}
                placeholder="Glutathione Injection Lotion Mixed | 10 | 30000 | 38000 | Nouveau lot"
                className="flex-1 border p-2 text-xs rounded-lg bg-white"
              />
              <button
                type="button"
                onClick={onParseInvoiceLines}
                className="px-4 py-2 bg-[#f68b1e] text-white text-xs font-bold rounded-lg uppercase"
              >
                Ajouter Ligne
              </button>
            </div>
          </div>

          {stagedBatchItems.length > 0 && (
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="bg-gray-100 text-gray-600 font-bold border-b">
                  <tr>
                    <th className="p-2.5">Nom Article (Conservé / Modifiable)</th>
                    <th className="p-2.5">Texte / Description</th>
                    <th className="p-2.5 w-24 text-center">Qté</th>
                    <th className="p-2.5 w-32 text-right">Coût Achat</th>
                    <th className="p-2.5 w-32 text-right">Nouveau Prix Vente</th>
                    <th className="p-2.5 w-16 text-center">Retirer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {stagedBatchItems.map((row) => (
                    <tr key={row.tempId}>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => onUpdateStagedRow(row.tempId, 'name', e.target.value)}
                          className="w-full border p-1.5 rounded font-bold text-xs"
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) =>
                            onUpdateStagedRow(row.tempId, 'description', e.target.value)
                          }
                          placeholder="Note / texte article"
                          className="w-full border p-1.5 rounded text-xs"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={row.qty}
                          onChange={(e) =>
                            onUpdateStagedRow(row.tempId, 'qty', parseFloat(e.target.value) || 0)
                          }
                          className="w-20 border p-1.5 rounded text-center font-bold text-xs"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          value={row.costPrice}
                          onChange={(e) =>
                            onUpdateStagedRow(
                              row.tempId,
                              'costPrice',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-28 border p-1.5 rounded text-right text-xs"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          min="0"
                          value={row.price}
                          onChange={(e) =>
                            onUpdateStagedRow(row.tempId, 'price', parseFloat(e.target.value) || 0)
                          }
                          className="w-28 border p-1.5 rounded text-right font-black text-orange-600 text-xs"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => onRemoveStagedRow(row.tempId)}
                          className="text-red-500 hover:text-red-700"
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
        </form>
      </div>

      {/* SINGLE PRODUCT FORM & BATCH CATALOG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-fit">
          <div className="flex justify-between items-center mb-4 pb-2 border-b">
            <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700">
              {editingProduct ? 'Modifier le produit' : 'Ajouter un produit (Ligne Séparée)'}
            </h3>
            {editingProduct && (
              <button
                type="button"
                onClick={onCancelEditProduct}
                className="text-gray-400 hover:text-red-500 text-xs flex items-center"
              >
                <X className="w-3.5 h-3.5 mr-1" /> Annuler
              </button>
            )}
          </div>
          <form onSubmit={onSaveProduct} className="space-y-3.5">
            <input
              type="text"
              placeholder="Nom du produit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border p-2.5 text-xs rounded-lg"
              required
            />
            <input
              type="text"
              placeholder="Batch Reference (e.g., BATCH-B)"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="w-full border p-2.5 text-xs rounded-lg uppercase"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-gray-400 font-bold block mb-1">
                  Prix Achat (Cost)
                </label>
                <input
                  type="number"
                  placeholder="Cost"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full border p-2.5 text-xs rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold block mb-1">
                  Prix Vente (Retail)
                </label>
                <input
                  type="number"
                  placeholder="Selling"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full border p-2.5 text-xs rounded-lg"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-gray-400 font-bold block mb-1">
                  Qté Initiale Achetée
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Initial"
                  value={initialQuantity}
                  onChange={(e) => setInitialQuantity(e.target.value)}
                  className="w-full border p-2.5 text-xs rounded-lg"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold block mb-1">
                  Qté Actuelle Stock
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Stock"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border p-2.5 text-xs rounded-lg"
                  required
                />
              </div>
            </div>
            <textarea
              placeholder="Description / Texte"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border p-2.5 text-xs rounded-lg h-16"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files[0])}
              className="w-full text-xs text-gray-500"
            />
            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-[#f68b1e] text-white text-xs py-3 rounded-lg font-bold uppercase tracking-wider"
            >
              {uploading
                ? 'Traitement...'
                : editingProduct
                ? 'Enregistrer les modifications'
                : 'Publier le produit'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b gap-3">
            <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700 flex items-center">
              <Layers className="w-4 h-4 mr-1.5 text-orange-600" /> Catalogue des Produits & Lots
            </h3>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowArchived(!showArchived)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  showArchived ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />{' '}
                <span>{showArchived ? 'Voir Actifs' : 'Voir Archivés (Audit)'}</span>
              </button>
              <select
                value={selectedBatchFilter}
                onChange={(e) => setSelectedBatchFilter(e.target.value)}
                className="border p-1.5 text-xs rounded-lg bg-gray-50 font-bold"
              >
                {uniqueBatches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[660px]">
              <thead>
                <tr className="bg-gray-50 text-gray-400 font-bold border-b">
                  <th className="p-2.5">Image</th>
                  <th className="p-2.5">Article</th>
                  <th className="p-2.5">Batch</th>
                  <th className="p-2.5">Achat (Cost)</th>
                  <th className="p-2.5">Prix Batch / Actuel</th>
                  <th className="p-2.5 text-center">Stock</th>
                  <th className="p-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProducts.map((p) => {
                  const effectivePrice = getEffectiveBatchPrice(p, priceMap);
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-gray-50/50 ${p.is_archived ? 'opacity-75 bg-gray-50' : ''}`}
                    >
                      <td className="p-2.5">
                        <img
                          src={p.image_url || DEFAULT_PRODUCT_IMAGE}
                          alt={p.name}
                          className="w-10 h-10 object-cover rounded-lg border"
                        />
                      </td>
                      <td className="p-2.5">
                        <div className="font-extrabold text-gray-900">
                          {p.name}
                          {p.is_archived && (
                            <span className="ml-2 text-[9px] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded">
                              Archivé
                            </span>
                          )}
                        </div>
                        {p.description && (
                          <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5">
                            {p.description}
                          </p>
                        )}
                      </td>
                      <td className="p-2.5">
                        <span className="bg-orange-100 text-orange-800 font-bold px-2 py-0.5 rounded text-[10px]">
                          {p.batch_reference || 'N/A'}
                        </span>
                      </td>
                      <td className="p-2.5 text-gray-500">{p.cost_price?.toLocaleString()}</td>
                      <td className="p-2.5">
                        <div className="font-bold text-orange-600">
                          {effectivePrice.toLocaleString()}
                        </div>
                        {effectivePrice !== (parseFloat(p.price) || 0) && (
                          <div className="text-[10px] text-gray-400">
                            Lot: {(parseFloat(p.price) || 0).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 text-center">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={p.quantity !== null ? p.quantity : 0}
                          onChange={(e) => onUpdateStockVolume(p.id, e.target.value)}
                          className="w-16 border text-center p-1 rounded font-bold"
                        />
                      </td>
                      <td className="p-2.5 text-center space-x-2">
                        <button
                          type="button"
                          onClick={() => onStartEditProduct(p)}
                          className="text-blue-500 hover:text-blue-700"
                        >
                          <Pencil className="w-4 h-4 inline" />
                        </button>
                        {p.is_archived ? (
                          <button
                            type="button"
                            onClick={() => onArchiveProduct(p.id, false)}
                            className="text-green-600 hover:text-green-800"
                          >
                            <RotateCcw className="w-4 h-4 inline" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onArchiveProduct(p.id, true)}
                            className="text-purple-600 hover:text-purple-800"
                          >
                            <Archive className="w-4 h-4 inline" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}