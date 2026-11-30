import { AlertTriangle, BookOpen, Check, FolderInput, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Catalogue, Product } from '../../../types/portal';

/* ============================================================================
 * 1. Move Products to Another Catalogue Modal
 * ============================================================================ */

interface MoveToCatalogueModalProps {
  productsToMove: Product[];
  catalogues: Catalogue[];
  onClose: () => void;
  onConfirmMove: (targetCatalogueId: string, mode: 'replace' | 'add') => void;
}

export function MoveToCatalogueModal({
  productsToMove,
  catalogues,
  onClose,
  onConfirmMove,
}: MoveToCatalogueModalProps) {
  const [search, setSearch] = useState('');
  const [selectedCatalogueId, setSelectedCatalogueId] = useState<string>('');
  const [assignMode, setAssignMode] = useState<'replace' | 'add'>('replace');

  useEffect(() => {
    if (productsToMove.length === 0) return;
    setSearch('');
    setSelectedCatalogueId(catalogues[0]?.id ?? '');
    setAssignMode('replace');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [productsToMove.length, catalogues, onClose]);

  const filteredCatalogues = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalogues;
    return catalogues.filter((c) => c.name.toLowerCase().includes(q));
  }, [catalogues, search]);

  if (productsToMove.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-product-catalogue-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#1E2D47] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#1E2D47] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FolderInput className="h-5 w-5 shrink-0 text-[#00C6E8]" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="move-product-catalogue-title"
                className="font-display text-base sm:text-lg font-bold text-white truncate"
              >
                Move to Catalogue
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {productsToMove.length}{' '}
                {productsToMove.length === 1 ? 'product' : 'products'} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#101C32] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {catalogues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#050B18] p-6 text-center">
              <BookOpen className="mx-auto h-6 w-6 text-[#00C6E8]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-white">
                No catalogues available
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Create a catalogue in the Catalogues section first.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAssignMode('replace')}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    assignMode === 'replace'
                      ? 'border-[#00C6E8] bg-[#101C32] text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#050B18] text-[#CBD5E1]'
                  }`}
                >
                  Move (Replace existing)
                </button>
                <button
                  type="button"
                  onClick={() => setAssignMode('add')}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    assignMode === 'add'
                      ? 'border-[#00C6E8] bg-[#101C32] text-[#00C6E8]'
                      : 'border-[#1E2D47] bg-[#050B18] text-[#CBD5E1]'
                  }`}
                >
                  Add to Catalogue
                </button>
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search catalogues..."
                  className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <ul className="max-h-56 divide-y divide-[#1E2D47] overflow-y-auto rounded-2xl border border-[#1E2D47] bg-[#050B18]">
                {filteredCatalogues.map((cat) => {
                  const selected = selectedCatalogueId === cat.id;
                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedCatalogueId(cat.id)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm transition-colors ${
                          selected
                            ? 'bg-[#101C32] text-[#00C6E8]'
                            : 'text-white hover:bg-[#101C32]/55'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{cat.name}</p>
                          <p className="text-[11px] tabular-nums text-[#94A3B8]">
                            {cat.productCount} products
                          </p>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E2D47] bg-[#091224] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedCatalogueId}
            onClick={() => onConfirmMove(selectedCatalogueId, assignMode)}
            className="inline-flex min-h-[40px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white disabled:opacity-45"
          >
            Confirm Move
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Delete Product Confirmation Modal (Single or Bulk)
 * ============================================================================ */

interface DeleteProductConfirmModalProps {
  productsToDelete: Product[];
  onClose: () => void;
  onConfirmDelete: () => void;
}

export function DeleteProductConfirmModal({
  productsToDelete,
  onClose,
  onConfirmDelete,
}: DeleteProductConfirmModalProps) {
  useEffect(() => {
    if (productsToDelete.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [productsToDelete.length, onClose]);

  if (productsToDelete.length === 0) return null;

  const isSingle = productsToDelete.length === 1;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-products-heading"
      aria-describedby="delete-products-desc"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#1E2D47] bg-[#0D1729] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-950/50 text-rose-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2
            id="delete-products-heading"
            className="font-display text-lg font-bold text-white"
          >
            {isSingle
              ? `Delete "${productsToDelete[0].name}"?`
              : `Delete ${productsToDelete.length} Products?`}
          </h2>
        </div>

        <p
          id="delete-products-desc"
          className="mt-3 text-sm leading-relaxed text-[#94A3B8]"
        >
          {isSingle
            ? 'This permanently removes the product, its variants, images, and private supplier records from local storage.'
            : `This permanently deletes ${productsToDelete.length} selected products and updates assigned catalogue counts.`}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            className="inline-flex min-h-[42px] items-center rounded-xl bg-rose-600 px-5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-500"
          >
            Delete {isSingle ? 'Product' : `${productsToDelete.length} Products`}
          </button>
        </div>
      </div>
    </div>
  );
}
