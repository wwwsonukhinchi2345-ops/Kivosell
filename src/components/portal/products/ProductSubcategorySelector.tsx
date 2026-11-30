import { Check, Edit3, FolderTree, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { ProductSubcategory } from '../../../types/portal';

interface ProductSubcategorySelectorProps {
  availableSubcategories: ProductSubcategory[];
  selectedNames: string[];
  onToggleName: (name: string) => void;
  onAddSubcategory: (name: string) => { ok: boolean; error?: string };
  onRenameSubcategory: (
    subcategoryId: string,
    nextName: string
  ) => { ok: boolean; error?: string };
  onDeleteSubcategory: (subcategoryId: string) => void;
  disabled?: boolean;
}

export function ProductSubcategorySelector({
  availableSubcategories,
  selectedNames,
  onToggleName,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
  disabled = false,
}: ProductSubcategorySelectorProps) {
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const selectedLower = new Set(
    selectedNames.map((s) => s.trim().toLowerCase())
  );

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setFeedbackError('Enter a subcategory name.');
      return;
    }
    const res = onAddSubcategory(trimmed);
    if (!res.ok) {
      setFeedbackError(res.error || 'Could not add subcategory.');
      return;
    }
    setFeedbackError(null);
    setNewName('');
    if (!disabled && !selectedLower.has(trimmed.toLowerCase())) {
      onToggleName(trimmed);
    }
  };

  const handleSaveRename = (subId: string) => {
    const res = onRenameSubcategory(subId, editingDraft);
    if (!res.ok) {
      setFeedbackError(res.error || 'Could not rename subcategory.');
      return;
    }
    setFeedbackError(null);
    setEditingId(null);
    setEditingDraft('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FolderTree className="h-3.5 w-3.5 text-[#00C6E8]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#CBD5E1]">
            Subcategories ({selectedNames.length} selected)
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsManageOpen((prev) => !prev);
            setFeedbackError(null);
          }}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-[11px] font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
        >
          <Edit3 className="h-3 w-3" aria-hidden="true" />
          <span>{isManageOpen ? 'Done Managing' : 'Add / Manage Subcategories'}</span>
        </button>
      </div>

      {/* Quick Assign Chips */}
      <div
        className={`flex flex-wrap gap-2 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      >
        {availableSubcategories.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            No subcategories yet. Click "Add / Manage Subcategories" to create one.
          </p>
        ) : (
          availableSubcategories.map((sub) => {
            const isSelected = selectedLower.has(sub.name.toLowerCase());
            return (
              <button
                key={sub.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggleName(sub.name)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'border-[#00C6E8] bg-[#1261FF]/20 text-white'
                    : 'border-[#1E2D47] bg-[#050B18] text-[#CBD5E1] hover:border-[#00C6E8]/45'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                    isSelected
                      ? 'border-[#00C6E8] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white'
                      : 'border-[#334155]'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span>{sub.name}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Inline Manage Subcategories Drawer */}
      {isManageOpen && (
        <div className="rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (feedbackError) setFeedbackError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder="New subcategory name (e.g., Insulated Flasks)"
              aria-label="New subcategory name"
              className="h-10 flex-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Subcategory</span>
            </button>
          </div>

          {feedbackError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs font-medium text-rose-200"
            >
              {feedbackError}
            </p>
          )}

          {availableSubcategories.length > 0 && (
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {availableSubcategories.map((sub) => {
                const isEditing = editingId === sub.id;
                return (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 py-2"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveRename(sub.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          aria-label={`Rename ${sub.name}`}
                          className="h-8 flex-1 rounded-lg border border-[#00C6E8] bg-[#050B18] px-2.5 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(sub.id)}
                          aria-label="Save subcategory rename"
                          className="inline-flex h-8 items-center rounded-lg bg-[#1261FF] px-2.5 text-[11px] font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setFeedbackError(null);
                          }}
                          aria-label="Cancel rename"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="truncate text-xs font-semibold text-white">
                          {sub.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(sub.id);
                              setEditingDraft(sub.name);
                              setFeedbackError(null);
                            }}
                            aria-label={`Rename subcategory ${sub.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#101C32] hover:text-[#00C6E8]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSubcategory(sub.id)}
                            aria-label={`Remove subcategory ${sub.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
