import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FolderInput,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type {
  GlobalProductImportRecord,
  GlobalProductItem,
} from '../../../types/globalProduct';
import type { Catalogue, Product, ProductStatus } from '../../../types/portal';
import { findExistingGlobalImport } from '../../../utils/globalProductStorage';
import { formatMoney } from '../../payments/paymentUtils';

interface GlobalBulkImportModalProps {
  selectedProducts: GlobalProductItem[];
  catalogues: Catalogue[];
  importRecords: GlobalProductImportRecord[];
  merchantProducts: Product[];
  onClose: () => void;
  onConfirmBulkImport: (params: {
    itemsToImport: GlobalProductItem[];
    destinationCatalogueId: string;
    status: ProductStatus;
  }) => { importedCount: number; skippedDuplicates: number };
  onOpenImportedTab: () => void;
}

export function GlobalBulkImportModal({
  selectedProducts,
  catalogues,
  importRecords,
  merchantProducts,
  onClose,
  onConfirmBulkImport,
  onOpenImportedTab,
}: GlobalBulkImportModalProps) {
  const [destinationCatalogueId, setDestinationCatalogueId] = useState(
    catalogues[0]?.id || ''
  );
  const [status, setStatus] = useState<ProductStatus>('active');
  const [completionResult, setCompletionResult] = useState<{
    importedCount: number;
    skippedDuplicates: number;
    catalogueName: string;
  } | null>(null);

  const { readyToImport, duplicateItems } = useMemo(() => {
    const ready: GlobalProductItem[] = [];
    const duplicates: GlobalProductItem[] = [];
    selectedProducts.forEach((item) => {
      const existing = findExistingGlobalImport(
        item.id,
        importRecords,
        merchantProducts
      );
      if (existing) duplicates.push(item);
      else ready.push(item);
    });
    return { readyToImport: ready, duplicateItems: duplicates };
  }, [selectedProducts, importRecords, merchantProducts]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!destinationCatalogueId || readyToImport.length === 0) return;

    const targetCat = catalogues.find((c) => c.id === destinationCatalogueId);
    const result = onConfirmBulkImport({
      itemsToImport: readyToImport,
      destinationCatalogueId,
      status,
    });
    setCompletionResult({
      importedCount: result.importedCount,
      skippedDuplicates:
        result.skippedDuplicates + duplicateItems.length,
      catalogueName: targetCat?.name || 'Selected Catalogue',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bulk import global products"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#101C32] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2D47] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
              <FolderInput className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Bulk Import Global Products
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Import multiple selected demo templates into a single destination catalogue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk import modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {completionResult ? (
          <div className="space-y-5 p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-white">
                Bulk Import Complete
              </h3>
              <p className="text-sm text-[#94A3B8]">
                Successfully imported{' '}
                <strong className="tabular-nums text-white">
                  {completionResult.importedCount}
                </strong>{' '}
                {completionResult.importedCount === 1 ? 'product' : 'products'}{' '}
                into{' '}
                <strong className="text-[#00C6E8]">
                  {completionResult.catalogueName}
                </strong>
                .
              </p>
              {completionResult.skippedDuplicates > 0 && (
                <p className="text-xs text-amber-300">
                  {completionResult.skippedDuplicates} already-imported item
                  {completionResult.skippedDuplicates === 1 ? ' was' : 's were'}{' '}
                  skipped automatically to prevent duplicates.
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#94A3B8] hover:text-white"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={onOpenImportedTab}
                className="inline-flex min-h-[40px] items-center rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
              >
                View Imported Products
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              {duplicateItems.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-950/25 p-3.5 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <p>
                    {duplicateItems.length} selected{' '}
                    {duplicateItems.length === 1 ? 'item is' : 'items are'}{' '}
                    already imported and will be skipped cleanly so no duplicates are added.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                    Destination Catalogue
                  </label>
                  <select
                    value={destinationCatalogueId}
                    onChange={(e) => setDestinationCatalogueId(e.target.value)}
                    className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    {catalogues.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                    Initial Product Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                  >
                    <option value="active">Active (Ready in Store)</option>
                    <option value="draft">Draft (Merchant Review)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#94A3B8]">
                  Ready to Import ({readyToImport.length})
                </p>
                {readyToImport.length === 0 ? (
                  <p className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 text-xs text-[#94A3B8]">
                    All selected items have already been imported.
                  </p>
                ) : (
                  <div className="max-h-56 divide-y divide-[#1E2D47] overflow-y-auto rounded-xl border border-[#1E2D47] bg-[#0D1729]">
                    {readyToImport.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#94A3B8]">
                            {item.category} · {item.skuCode}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-[#00C6E8]">
                          {formatMoney(item.suggestedSellingPrice)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#1E2D47] bg-[#0D1729] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs font-semibold text-[#94A3B8] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={readyToImport.length === 0 || !destinationCatalogueId}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Check className="h-4 w-4" />
                <span>
                  Import {readyToImport.length}{' '}
                  {readyToImport.length === 1 ? 'Product' : 'Products'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
