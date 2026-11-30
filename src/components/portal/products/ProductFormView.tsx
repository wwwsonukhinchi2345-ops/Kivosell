import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type {
  Catalogue,
  Product,
  ProductImage,
  ProductPrivateInformation,
  ProductSpecification,
  ProductStatus,
  ProductVariant,
} from '../../../types/portal';
import { formatMoney } from '../../payments/paymentUtils';
import {
  createProductVariantId,
  normalizeProductImages,
} from '../../../utils/productStorage';
import { ProductImageManager } from './ProductImageManager';

export interface ProductFormPayload {
  name: string;
  description: string;
  sellingPrice: number;
  mrp: number | null;
  sku: string;
  unit: string;
  stockQuantity: number;
  minimumOrderQuantity: number;
  status: ProductStatus;
  images: ProductImage[];
  catalogueIds: string[];
  variants: ProductVariant[];
  specifications: ProductSpecification[];
  privateInfo: ProductPrivateInformation;
}

interface ProductFormViewProps {
  mode: 'create' | 'edit';
  initialProduct?: Product | null;
  defaultCatalogueId?: string;
  catalogues: Catalogue[];
  onCancel: () => void;
  onSubmit: (payload: ProductFormPayload) => void;
}

const PRODUCT_UNIT_OPTIONS = [
  'Piece',
  'Box',
  'Set',
  'Kg',
  'Packet',
  'Dozen',
  'Litre',
  'Carton',
  'Pack',
  'Pair',
];

const VARIANT_PRESETS: Array<{ label: string; values: string[] }> = [
  {
    label: 'Buckets (10L / 15L / 20L / 25L)',
    values: ['10 Litre', '15 Litre', '20 Litre', '25 Litre'],
  },
  {
    label: 'Mug Sizes (Small / Medium / Large)',
    values: ['Small', 'Medium', 'Large'],
  },
  {
    label: 'Apparel (S / M / L / XL / XXL)',
    values: ['S', 'M', 'L', 'XL', 'XXL'],
  },
];

export function ProductFormView({
  mode,
  initialProduct,
  defaultCatalogueId,
  catalogues,
  onCancel,
  onSubmit,
}: ProductFormViewProps) {
  const [name, setName] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [unit, setUnit] = useState('Piece');
  const [stockQuantity, setStockQuantity] = useState('10');
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState('1');
  const [status, setStatus] = useState<ProductStatus>('active');
  const [images, setImages] = useState<ProductImage[]>([]);
  const [catalogueIds, setCatalogueIds] = useState<string[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [specifications, setSpecifications] = useState<ProductSpecification[]>([]);

  // Private merchant-only fields
  const [manufacturerName, setManufacturerName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [internalPurchaseCost, setInternalPurchaseCost] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  // Catalogue multi-select dropdown state
  const [isCatDropdownOpen, setIsCatDropdownOpen] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const catDropdownRef = useRef<HTMLDivElement | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const validCatIds = new Set(catalogues.map((c) => c.id));
    if (mode === 'edit' && initialProduct) {
      setName(initialProduct.name);
      setSellingPrice(String(initialProduct.sellingPrice));
      setMrp(initialProduct.mrp !== null ? String(initialProduct.mrp) : '');
      setDescription(initialProduct.description);
      setSku(initialProduct.sku);
      setUnit(initialProduct.unit || 'Piece');
      setStockQuantity(String(initialProduct.stockQuantity));
      setMinimumOrderQuantity(String(initialProduct.minimumOrderQuantity));
      setStatus(initialProduct.status);
      setImages(normalizeProductImages(initialProduct.images));
      setCatalogueIds(
        initialProduct.catalogueIds.filter((id) => validCatIds.has(id))
      );
      setVariants(initialProduct.variants.map((v) => ({ ...v })));
      setSpecifications(initialProduct.specifications.map((s) => ({ ...s })));
      setManufacturerName(initialProduct.privateInfo.manufacturerName);
      setBrandName(initialProduct.privateInfo.brandName);
      setSupplierName(initialProduct.privateInfo.supplierName);
      setInternalPurchaseCost(
        initialProduct.privateInfo.internalPurchaseCost !== null
          ? String(initialProduct.privateInfo.internalPurchaseCost)
          : ''
      );
      setInternalNotes(initialProduct.privateInfo.internalNotes);
    } else {
      setName('');
      setSellingPrice('');
      setMrp('');
      setDescription('');
      setSku('');
      setUnit('Piece');
      setStockQuantity('25');
      setMinimumOrderQuantity('1');
      setStatus('active');
      setImages([]);
      setCatalogueIds(
        defaultCatalogueId && validCatIds.has(defaultCatalogueId)
          ? [defaultCatalogueId]
          : []
      );
      setVariants([]);
      setSpecifications([]);
      setManufacturerName('');
      setBrandName('');
      setSupplierName('');
      setInternalPurchaseCost('');
      setInternalNotes('');
    }
    setFormError(null);
    setIsCatDropdownOpen(false);
    setCatSearch('');
  }, [mode, initialProduct, defaultCatalogueId, catalogues]);

  useEffect(() => {
    if (!isCatDropdownOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        catDropdownRef.current &&
        !catDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCatDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isCatDropdownOpen]);

  const filteredCatalogues = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return catalogues;
    return catalogues.filter((c) => c.name.toLowerCase().includes(q));
  }, [catalogues, catSearch]);

  const catalogueMap = useMemo(
    () => new Map(catalogues.map((c) => [c.id, c])),
    [catalogues]
  );

  const toggleCatalogue = (catId: string) => {
    setCatalogueIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  // Variants helpers
  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: createProductVariantId(),
        name: '',
        sku: sku ? `${sku}-${prev.length + 1}` : '',
        additionalPrice: 0,
        stockQuantity: 10,
        isAvailable: true,
      },
    ]);
  };

  const handleApplyVariantPreset = (presetValues: string[]) => {
    setVariants((prev) => {
      const existingNames = new Set(prev.map((v) => v.name.trim().toLowerCase()));
      const additions: ProductVariant[] = [];
      for (const val of presetValues) {
        if (existingNames.has(val.toLowerCase())) continue;
        const cleanSuffix = val.replace(/\s+/g, '').toUpperCase().slice(0, 6);
        additions.push({
          id: createProductVariantId(),
          name: val,
          sku: sku ? `${sku}-${cleanSuffix}` : '',
          additionalPrice: 0,
          stockQuantity: Number.parseInt(stockQuantity, 10) || 10,
          isAvailable: true,
        });
      }
      return [...prev, ...additions];
    });
  };

  const handleUpdateVariant = (
    variantId: string,
    patch: Partial<ProductVariant>
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, ...patch } : v))
    );
  };

  const handleRemoveVariant = (variantId: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== variantId));
  };

  // Specifications helpers
  const handleAddSpec = () => {
    setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleUpdateSpec = (
    index: number,
    field: 'key' | 'value',
    value: string
  ) => {
    setSpecifications((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, [field]: value } : s))
    );
  };

  const handleRemoveSpec = (index: number) => {
    setSpecifications((prev) => prev.filter((_, idx) => idx !== index));
  };

  const parsedSelling = Number.parseFloat(sellingPrice);
  const parsedPurchaseCost = Number.parseFloat(internalPurchaseCost);
  const estimatedMargin =
    Number.isFinite(parsedSelling) &&
    Number.isFinite(parsedPurchaseCost) &&
    internalPurchaseCost.trim() !== ''
      ? parsedSelling - parsedPurchaseCost
      : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Please enter a product name.');
      return;
    }

    const priceVal = Number.parseFloat(sellingPrice);
    if (!Number.isFinite(priceVal) || priceVal < 0 || sellingPrice.trim() === '') {
      setFormError('Please enter a valid selling price.');
      return;
    }

    const trimmedMrp = mrp.trim();
    let mrpVal: number | null = null;
    if (trimmedMrp) {
      const parsedMrp = Number.parseFloat(trimmedMrp);
      if (!Number.isFinite(parsedMrp) || parsedMrp < 0) {
        setFormError('MRP must be a valid positive number.');
        return;
      }
      mrpVal = parsedMrp;
    }

    const stockVal = Math.max(0, Number.parseInt(stockQuantity || '0', 10) || 0);
    const moqVal = Math.max(1, Number.parseInt(minimumOrderQuantity || '1', 10) || 1);

    const trimmedCost = internalPurchaseCost.trim();
    let purchaseCostVal: number | null = null;
    if (trimmedCost) {
      const parsedCost = Number.parseFloat(trimmedCost);
      if (!Number.isFinite(parsedCost) || parsedCost < 0) {
        setFormError('Internal purchase cost must be a valid non-negative number.');
        return;
      }
      purchaseCostVal = parsedCost;
    }

    const cleanVariants = variants
      .map((v) => ({
        ...v,
        name: v.name.trim(),
        sku: v.sku.trim(),
        additionalPrice: Number.isFinite(v.additionalPrice)
          ? v.additionalPrice
          : 0,
        stockQuantity: Math.max(0, Math.floor(v.stockQuantity || 0)),
      }))
      .filter((v) => v.name.length > 0);

    const cleanSpecs = specifications
      .map((s) => ({ key: s.key.trim(), value: s.value.trim() }))
      .filter((s) => s.key.length > 0 && s.value.length > 0);

    onSubmit({
      name: trimmedName,
      description: description.trim(),
      sellingPrice: priceVal,
      mrp: mrpVal,
      sku: sku.trim(),
      unit: unit.trim() || 'Piece',
      stockQuantity: stockVal,
      minimumOrderQuantity: moqVal,
      status,
      images: normalizeProductImages(images),
      catalogueIds,
      variants: cleanVariants,
      specifications: cleanSpecs,
      privateInfo: {
        manufacturerName: manufacturerName.trim(),
        brandName: brandName.trim(),
        supplierName: supplierName.trim(),
        internalPurchaseCost: purchaseCostVal,
        internalNotes: internalNotes.trim(),
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#94A3B8]">
              Products /{' '}
              <span className="text-[#00C6E8]">
                {mode === 'create' ? 'Add New Product' : 'Edit Product'}
              </span>
            </p>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
              {mode === 'create'
                ? 'Add New Product'
                : `Edit "${initialProduct?.name || 'Product'}"`}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(0,198,232,0.55)] hover:brightness-110"
          >
            {mode === 'create' ? 'Save Product' : 'Update Product'}
          </button>
        </div>
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs sm:text-sm font-medium text-rose-200"
        >
          {formError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* Left Primary Column */}
        <div className="xl:col-span-8 space-y-5">
          {/* 1. Core Product Information */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-white">
              Product Information
            </h2>

            <div>
              <label
                htmlFor="product-name"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Product Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="product-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Heavy Duty Plastic Bucket 20L"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="product-price"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  Selling Price (INR) <span className="text-rose-400">*</span>
                </label>
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="185"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="product-mrp"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  MRP (Optional)
                </label>
                <input
                  id="product-mrp"
                  type="number"
                  min="0"
                  step="0.01"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  placeholder="240"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="product-sku"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  SKU / Product Code
                </label>
                <input
                  id="product-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="BKT-20L-HD"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="product-unit"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  Product Unit
                </label>
                <select
                  id="product-unit"
                  value={PRODUCT_UNIT_OPTIONS.includes(unit) ? unit : 'Custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'Custom') setUnit(e.target.value);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                >
                  {PRODUCT_UNIT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="product-stock"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  Stock Quantity
                </label>
                <input
                  id="product-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="product-moq"
                  className="block text-xs font-semibold text-[#CBD5E1]"
                >
                  Minimum Order Quantity
                </label>
                <input
                  id="product-moq"
                  type="number"
                  min="1"
                  step="1"
                  value={minimumOrderQuantity}
                  onChange={(e) => setMinimumOrderQuantity(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="product-description"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Product Description
              </label>
              <textarea
                id="product-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe material quality, dimensions, packaging details, and wholesale highlights for buyers..."
                className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
          </section>

          {/* 2. Product Images */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
            <ProductImageManager images={images} onChange={setImages} />
          </section>

          {/* 3. Product Variants */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Product Variants (Optional)
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Add size, capacity, color, or pack options with optional extra price and variant SKU.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3.5 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25 whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Variant</span>
              </button>
            </div>

            {/* Quick Wholesale Size Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#94A3B8]">
                <Sparkles className="h-3 w-3 text-[#00C6E8]" aria-hidden="true" />
                Quick Presets:
              </span>
              {VARIANT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleApplyVariantPreset(preset.values)}
                  className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
                >
                  + {preset.label}
                </button>
              ))}
            </div>

            {variants.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#1E2D47] bg-[#0D1729] px-4 py-5 text-center text-xs text-[#94A3B8]">
                No variants added. Single SKU pricing applies unless you add size or pack options above.
              </p>
            ) : (
              <div className="space-y-3">
                {variants.map((variant, idx) => (
                  <div
                    key={variant.id}
                    className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-[#94A3B8]">
                          Variant Name #{idx + 1}
                        </label>
                        <input
                          type="text"
                          value={variant.name}
                          onChange={(e) =>
                            handleUpdateVariant(variant.id, { name: e.target.value })
                          }
                          placeholder="e.g. 20 Litre / Large"
                          className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#94A3B8]">
                          Variant SKU
                        </label>
                        <input
                          type="text"
                          value={variant.sku}
                          onChange={(e) =>
                            handleUpdateVariant(variant.id, { sku: e.target.value })
                          }
                          placeholder="BKT-20L"
                          className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 font-mono text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#94A3B8]">
                          Extra Price (₹)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={variant.additionalPrice}
                          onChange={(e) =>
                            handleUpdateVariant(variant.id, {
                              additionalPrice:
                                Number.parseFloat(e.target.value) || 0,
                            })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#94A3B8]">
                          Stock
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={variant.stockQuantity}
                          onChange={(e) =>
                            handleUpdateVariant(variant.id, {
                              stockQuantity: Math.max(
                                0,
                                Number.parseInt(e.target.value, 10) || 0
                              ),
                            })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-2.5 text-xs tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-1 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(variant.id)}
                          aria-label={`Remove variant ${variant.name || idx + 1}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-rose-300 hover:border-rose-500/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[#CBD5E1]">
                        <input
                          type="checkbox"
                          checked={variant.isAvailable}
                          onChange={(e) =>
                            handleUpdateVariant(variant.id, {
                              isAvailable: e.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded border-[#1E2D47] bg-[#050B18] accent-[#00C6E8]"
                        />
                        <span>Available to buyers on Public Storefront</span>
                      </label>
                      {Number.isFinite(parsedSelling) && (
                        <span className="tabular-nums font-semibold text-[#00C6E8]">
                          Buyer Price:{' '}
                          {formatMoney(
                            parsedSelling + (variant.additionalPrice || 0),
                            'INR'
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Optional Public Specifications */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Public Specifications (Optional)
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Customer-visible specs such as Material, Capacity, Finish, or Carton Size.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSpec}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Spec</span>
              </button>
            </div>

            {specifications.length > 0 && (
              <div className="space-y-2.5">
                {specifications.map((spec, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={spec.key}
                      onChange={(e) => handleUpdateSpec(idx, 'key', e.target.value)}
                      placeholder="Attribute (e.g. Material)"
                      className="h-10 flex-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) => handleUpdateSpec(idx, 'value', e.target.value)}
                      placeholder="Value (e.g. Virgin PP Grade)"
                      className="h-10 flex-1 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSpec(idx)}
                      aria-label="Remove specification"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] text-rose-300 hover:border-rose-500/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Secondary Column: Status, Catalogues, Private Wholesale Business Info */}
        <div className="xl:col-span-4 space-y-5">
          {/* Status Card */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-white">
              Product Status
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'active',
                    label: 'Active',
                    desc: 'Live in catalogues & store',
                  },
                  {
                    id: 'draft',
                    label: 'Draft',
                    desc: 'Hidden until ready',
                  },
                ] as const
              ).map((opt) => {
                const selected = status === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatus(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-[#00C6E8] bg-[#0D1729]'
                        : 'border-[#1E2D47] bg-[#050B18] hover:border-[#00C6E8]/40'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold ${
                        selected ? 'text-[#00C6E8]' : 'text-white'
                      }`}
                    >
                      {opt.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Catalogue Assignment Card (Strictly existing catalogues) */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3.5">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Catalogue Assignment
              </h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Assign this product to one or more existing catalogues.
              </p>
            </div>

            {catalogues.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1E2D47] bg-[#0D1729] p-4 text-center">
                <BookOpen className="mx-auto h-5 w-5 text-[#00C6E8]" aria-hidden="true" />
                <p className="mt-2 text-xs font-semibold text-white">
                  No catalogues created yet
                </p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  You can save this product now and assign it later after creating catalogues in the Catalogues section.
                </p>
              </div>
            ) : (
              <div ref={catDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsCatDropdownOpen((prev) => !prev)}
                  aria-expanded={isCatDropdownOpen}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#1E2D47] bg-[#050B18] px-3.5 text-left text-xs sm:text-sm text-white hover:border-[#00C6E8]/60"
                >
                  <span className="truncate">
                    {catalogueIds.length === 0
                      ? 'Select existing catalogues...'
                      : `${catalogueIds.length} ${
                          catalogueIds.length === 1 ? 'catalogue' : 'catalogues'
                        } selected`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                      isCatDropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isCatDropdownOpen && (
                  <div className="mt-2 rounded-2xl border border-[#1E2D47] bg-[#0D1729] p-2 shadow-xl">
                    <div className="relative mb-2">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={catSearch}
                        onChange={(e) => setCatSearch(e.target.value)}
                        placeholder="Search catalogues..."
                        className="h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] pl-8 pr-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                      />
                    </div>

                    <ul className="max-h-48 space-y-1 overflow-y-auto">
                      {filteredCatalogues.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-[#94A3B8]">
                          No matching catalogues found.
                        </li>
                      ) : (
                        filteredCatalogues.map((cat) => {
                          const checked = catalogueIds.includes(cat.id);
                          return (
                            <li key={cat.id}>
                              <button
                                type="button"
                                onClick={() => toggleCatalogue(cat.id)}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                                  checked
                                    ? 'bg-[#101C32] text-[#00C6E8]'
                                    : 'text-[#CBD5E1] hover:bg-[#101C32]/65 hover:text-white'
                                }`}
                              >
                                <span className="truncate">{cat.name}</span>
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    checked
                                      ? 'border-[#00C6E8] bg-[#00C6E8] text-[#050B18]'
                                      : 'border-[#334155] bg-[#050B18]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>
                )}

                {catalogueIds.length > 0 && (
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {catalogueIds.map((cid) => {
                      const cat = catalogueMap.get(cid);
                      if (!cat) return null;
                      return (
                        <li
                          key={cid}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2.5 py-1 text-xs font-medium text-white"
                        >
                          <span className="truncate max-w-[160px]">{cat.name}</span>
                          <button
                            type="button"
                            onClick={() => toggleCatalogue(cid)}
                            aria-label={`Unassign ${cat.name}`}
                            className="text-[#94A3B8] hover:text-rose-300"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Private Wholesale Business Information (Strictly Merchant-Only) */}
          <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 space-y-3.5">
            <div className="flex items-start gap-2.5 border-b border-[#1E2D47] pb-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  Wholesale Business Info (Private)
                </h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#94A3B8]">
                  Visible only to you inside this merchant portal. Never exposed on Public Storefront or customer previews.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="priv-manufacturer"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Manufacturer Name
              </label>
              <input
                id="priv-manufacturer"
                type="text"
                value={manufacturerName}
                onChange={(e) => setManufacturerName(e.target.value)}
                placeholder="e.g. Apex Polymers Pvt Ltd"
                className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="priv-brand"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Brand Name
              </label>
              <input
                id="priv-brand"
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. DuraPlast"
                className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="priv-supplier"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Supplier Name
              </label>
              <input
                id="priv-supplier"
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Bharat Wholesale Distributors"
                className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="priv-cost"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Internal Purchase Cost (INR)
              </label>
              <input
                id="priv-cost"
                type="number"
                min="0"
                step="0.01"
                value={internalPurchaseCost}
                onChange={(e) => setInternalPurchaseCost(e.target.value)}
                placeholder="e.g. 122"
                className="mt-1 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {estimatedMargin !== null && (
                <p
                  className={`mt-1.5 text-xs font-semibold tabular-nums ${
                    estimatedMargin >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  Est. Margin: {formatMoney(estimatedMargin, 'INR')} per {unit}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="priv-notes"
                className="block text-xs font-semibold text-[#CBD5E1]"
              >
                Internal Notes
              </label>
              <textarea
                id="priv-notes"
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Lead time, carton packing rules, supplier payment terms..."
                className="mt-1 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
