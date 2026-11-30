import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  FolderOpen,
  Image,
  Link2,
  Loader2,
  Monitor,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  addProductsToCatalogue,
  createMerchantCatalogue,
  deleteMerchantCatalogues,
  fetchMerchantCatalogueById,
  fetchMerchantProducts,
  removeProductFromCatalogue,
  saveUiCatalogueLabelsForId,
  createOrSaveMerchantProduct,
  updateMerchantCatalogueTitle,
  validateProductImageFile,
} from '../../services/supabaseCataloguesService';
import type {
  CatalogueItem,
  CatalogueLabel,
  CatalogueProduct,
  ProductSourceType,
} from '../../types/dashboard';
import type { Product } from '../../types/portal';
import type { PaymentLink, ProductLinkPrefill } from '../../types/payments';
import { formatCatalogueDate } from '../../utils/catalogueStorage';
import { CreatePaymentLinkModal } from '../payments/CreatePaymentLinkModal';
import { formatMoney } from '../payments/paymentUtils';
import { EditCatalogueTitleDialog } from './EditCatalogueTitleDialog';
import { AssignCatalogueLabelsModal, CreateLabelModal } from './LabelModals';

interface CatalogueEditorProps {
  initialCatalogue: CatalogueItem;
  isNew: boolean;
  isSupabaseAuthenticated?: boolean;
  defaultCurrency?: string;
  businessId?: string;
  availableLabels?: CatalogueLabel[];
  onCreateLabel?: (name: string) => { ok: boolean; error?: string };
  onBack: () => void;
  onTitleUpdated: (catalogue: CatalogueItem, isNew: boolean) => void;
  onSaveCatalogue: (catalogue: CatalogueItem) => void;
  onDeleteCatalogue?: (
    catalogueId: string
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onCatalogueReloaded?: (catalogue: CatalogueItem) => void;
  onViewPaymentLinks?: (createdLink: PaymentLink) => void;
}

interface PendingUploadItem {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  price: string;
  currency: string;
  sku: string;
  description: string;
}

const PRODUCT_SOURCES: Array<{
  id: ProductSourceType;
  label: string;
  icon: typeof Monitor;
}> = [
  { id: 'computer', label: 'COMPUTER', icon: Monitor },
  { id: 'library', label: 'LIBRARY', icon: FolderOpen },
  { id: 'camera', label: 'CAMERA', icon: Camera },
  { id: 'gallery', label: 'GALLERY', icon: Image },
];

const ACCEPTED_IMAGE_INPUT =
  'image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif';

function deriveProductNameFromFile(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Product';
  return cleaned.slice(0, 80);
}

function mapPortalProductToCatalogueItem(
  product: Product,
  fallbackCurrency: string
): CatalogueProduct {
  const primaryImage =
    product.images.find((img) => img.isPrimary)?.url ||
    product.images[0]?.url ||
    undefined;
  const primaryPath =
    product.images.find((img) => img.isPrimary)?.storagePath ||
    product.images[0]?.storagePath ||
    undefined;

  return {
    id: product.id,
    name: product.name,
    description: product.description || '',
    price: product.sellingPrice,
    currency: product.currency || fallbackCurrency || 'INR',
    image: primaryImage,
    imagePath: primaryPath,
    sku: product.sku || undefined,
    inStock: product.stockQuantity > 0,
  };
}

export function CatalogueEditor({
  initialCatalogue,
  isNew,
  isSupabaseAuthenticated = false,
  defaultCurrency = 'INR',
  businessId = 'biz_default-merchant',
  availableLabels = [],
  onCreateLabel,
  onBack,
  onTitleUpdated,
  onSaveCatalogue,
  onDeleteCatalogue,
  onCatalogueReloaded,
  onViewPaymentLinks,
}: CatalogueEditorProps) {
  const resolvedDefaultCurrency =
    (defaultCurrency || 'INR').trim().toUpperCase() || 'INR';

  const [draft, setDraft] = useState<CatalogueItem>(initialCatalogue);
  const [isPersistedInDb, setIsPersistedInDb] = useState<boolean>(!isNew);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [isSavingCatalogue, setIsSavingCatalogue] = useState<boolean>(false);

  const [isTitleDialogOpen, setIsTitleDialogOpen] = useState(false);
  const [isAssignLabelsOpen, setIsAssignLabelsOpen] = useState(false);
  const [isCreateLabelOpen, setIsCreateLabelOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeletingCatalogue, setIsDeletingCatalogue] = useState(false);

  // Manual product modal state
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductCurrency, setNewProductCurrency] = useState(
    resolvedDefaultCurrency
  );
  const [newProductSku, setNewProductSku] = useState('');
  const [newProductDescription, setNewProductDescription] = useState('');
  const [newProductImage, setNewProductImage] = useState('');
  const [newProductFile, setNewProductFile] = useState<File | null>(null);
  const [newProductFilePreview, setNewProductFilePreview] = useState<
    string | null
  >(null);
  const [isSubmittingProduct, setIsSubmittingProduct] = useState(false);
  const [productFormError, setProductFormError] = useState<string | null>(null);

  // Computer / Gallery / Camera staged upload modal state
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [uploadModalSource, setUploadModalSource] = useState<
    'computer' | 'gallery' | 'camera'
  >('computer');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploadingProducts, setIsUploadingProducts] = useState(false);

  // Camera capture modal state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Product Library modal state
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryProducts, setLibraryProducts] = useState<Product[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [librarySearch, setLibrarySearch] = useState('');
  const [selectedLibraryIds, setSelectedLibraryIds] = useState<string[]>([]);
  const [isLinkingLibrary, setIsLinkingLibrary] = useState(false);

  const [paymentLinkPrefill, setPaymentLinkPrefill] =
    useState<ProductLinkPrefill | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sourceNotice, setSourceNotice] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const computerInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const manualFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadsRef = useRef<PendingUploadItem[]>(pendingUploads);
  pendingUploadsRef.current = pendingUploads;

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraReady(false);
  }, []);

  const clearPendingUploads = useCallback(() => {
    setPendingUploads((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    setUploadError(null);
  }, []);

  useEffect(() => {
    setDraft(initialCatalogue);
    setIsPersistedInDb(!isNew);
    setSaveError(null);
    setSourceNotice(null);
    setIsMenuOpen(false);
  }, [initialCatalogue, isNew]);

  // Reload saved catalogue details + linked products from Supabase on reopen
  useEffect(() => {
    if (isNew || !isSupabaseAuthenticated || !initialCatalogue.id) return;
    let cancelled = false;
    setIsLoadingDetails(true);

    fetchMerchantCatalogueById(initialCatalogue.id)
      .then((res) => {
        if (cancelled) return;
        if (res.ok && res.catalogue) {
          setDraft(res.catalogue);
          setIsPersistedInDb(true);
          onCatalogueReloaded?.(res.catalogue);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingDetails(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialCatalogue.id, isNew, isSupabaseAuthenticated]);

  // Cleanup camera stream and object URLs on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      for (const item of pendingUploadsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (!newProductFilePreview) return;
    return () => {
      URL.revokeObjectURL(newProductFilePreview);
    };
  }, [newProductFilePreview]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!sourceNotice) return;
    const timer = window.setTimeout(() => {
      setSourceNotice(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [sourceNotice]);

  // Initialize webcam when Camera modal opens
  useEffect(() => {
    if (!isCameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setIsCameraReady(false);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        'Live camera preview is not supported in this browser. Use "Take Photo with Device" below.'
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current
            .play()
            .then(() => {
              if (!cancelled) setIsCameraReady(true);
            })
            .catch(() => {
              if (!cancelled) setIsCameraReady(true);
            });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access or use "Take Photo with Device" below.'
            : err instanceof DOMException && err.name === 'NotFoundError'
              ? 'No camera device detected on this machine. Use "Take Photo with Device" below.'
              : 'Unable to open live camera. Use "Take Photo with Device" below.';
        setCameraError(message);
      });

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isCameraOpen, stopCameraStream]);

  const trimmedTitle = draft.name.trim();
  const hasTitle = trimmedTitle.length > 0;

  const existingProductIdSet = useMemo(
    () => new Set((draft.products ?? []).map((p) => p.id)),
    [draft.products]
  );

  const filteredLibraryProducts = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return libraryProducts;
    return libraryProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [libraryProducts, librarySearch]);

  const handleOpenTitleDialog = () => {
    setIsMenuOpen(false);
    setIsTitleDialogOpen(true);
  };

  const handleSaveTitle = async (nextTitle: string, nextCategory?: string) => {
    const resolvedCategory =
      typeof nextCategory === 'string'
        ? nextCategory.trim()
        : (draft.category ?? draft.categoryHint ?? '');
    const updated: CatalogueItem = {
      ...draft,
      name: nextTitle,
      category: resolvedCategory,
      categoryHint: resolvedCategory,
      lastOpenedDate: formatCatalogueDate(),
    };
    setDraft(updated);
    setIsTitleDialogOpen(false);
    setSaveError(null);

    if (isSupabaseAuthenticated && isPersistedInDb) {
      setIsSavingCatalogue(true);
      const res = await updateMerchantCatalogueTitle(draft.id, nextTitle);
      setIsSavingCatalogue(false);
      if (!res.ok || !res.catalogue) {
        setSaveError(
          res.error || 'Could not update catalogue title in Supabase.'
        );
        return;
      }
      const merged: CatalogueItem = {
        ...res.catalogue,
        category: resolvedCategory,
        categoryHint: resolvedCategory,
      };
      setDraft(merged);
      onTitleUpdated(merged, false);
      setSourceNotice('Catalogue title saved.');
      return;
    }

    onTitleUpdated(updated, !isPersistedInDb);
  };

  const handleDoneClick = async () => {
    if (isSavingCatalogue) return;
    if (!hasTitle) {
      setSaveError('Please enter a catalogue title before saving.');
      return;
    }

    if (!isSupabaseAuthenticated) {
      onSaveCatalogue({
        ...draft,
        name: trimmedTitle,
        lastOpenedDate: formatCatalogueDate(),
      });
      return;
    }

    setSaveError(null);
    setIsSavingCatalogue(true);

    try {
      const linkedProductIds = (draft.products ?? [])
        .map((p) => p.id)
        .filter((id) => Boolean(id) && !id.startsWith('prod-'));

      const res = isPersistedInDb
        ? await updateMerchantCatalogueTitle(
            draft.id,
            trimmedTitle,
            linkedProductIds
          )
        : await createMerchantCatalogue({
            title: trimmedTitle,
            productIds: linkedProductIds,
          });

      if (!res.ok || !res.catalogue) {
        setSaveError(
          res.error || 'Unable to save catalogue to Supabase. Please try again.'
        );
        return;
      }

      if (draft.labelIds && draft.labelIds.length > 0) {
        saveUiCatalogueLabelsForId(res.catalogue.id, draft.labelIds);
      }

      const finalCatalogue: CatalogueItem = {
        ...res.catalogue,
        category: draft.category || draft.categoryHint,
        categoryHint: draft.categoryHint || draft.category,
        labelIds: draft.labelIds ?? res.catalogue.labelIds,
      };

      setDraft(finalCatalogue);
      setIsPersistedInDb(true);
      onSaveCatalogue(finalCatalogue);
    } finally {
      setIsSavingCatalogue(false);
    }
  };

  const stageFilesForProductCreation = (
    files: File[],
    source: 'computer' | 'gallery' | 'camera'
  ) => {
    if (files.length === 0) return;

    const validItems: PendingUploadItem[] = [];
    const skippedReasons: string[] = [];

    for (const file of files) {
      const check = validateProductImageFile(file);
      if (!check.ok) {
        skippedReasons.push(check.error);
        continue;
      }
      validItems.push({
        id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: deriveProductNameFromFile(file.name),
        price: '',
        currency: resolvedDefaultCurrency,
        sku: '',
        description: '',
      });
    }

    if (validItems.length === 0) {
      setSaveError(
        skippedReasons[0] ||
          'No valid image files selected. Use PNG, JPG, WebP, or GIF up to 5 MB.'
      );
      return;
    }

    if (skippedReasons.length > 0) {
      setUploadError(skippedReasons.join(' '));
    } else {
      setUploadError(null);
    }

    setUploadModalSource(source);
    setPendingUploads((prev) => [...prev, ...validItems]);
  };

  const handleFileInputSelected = (
    event: ChangeEvent<HTMLInputElement>,
    source: 'computer' | 'gallery' | 'camera'
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    stageFilesForProductCreation(files, source);
  };

  const handleCaptureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
      setCameraError('Camera stream is not ready yet. Please wait a moment.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Unable to capture image frame from camera.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Failed to encode captured camera image.');
          return;
        }
        const file = new File([blob], `camera-product-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCameraStream();
        setIsCameraOpen(false);
        stageFilesForProductCreation([file], 'camera');
      },
      'image/jpeg',
      0.92
    );
  };

  const handleOpenLibrary = async () => {
    setIsLibraryOpen(true);
    setLibraryError(null);
    setLibrarySearch('');
    setSelectedLibraryIds([]);

    if (!isSupabaseAuthenticated) {
      setLibraryProducts([]);
      setLibraryError(
        'Sign in with your Supabase merchant account to browse your Product Library.'
      );
      return;
    }

    setIsLoadingLibrary(true);
    const res = await fetchMerchantProducts();
    setIsLoadingLibrary(false);

    if (!res.ok) {
      setLibraryError(res.error || 'Failed to load your Product Library.');
      return;
    }

    setLibraryProducts(res.products);
  };

  const handleConfirmLibrarySelection = async () => {
    const unlinkedSelectedIds = selectedLibraryIds.filter(
      (id) => !existingProductIdSet.has(id)
    );
    if (unlinkedSelectedIds.length === 0) {
      setIsLibraryOpen(false);
      return;
    }

    if (isSupabaseAuthenticated && isPersistedInDb) {
      setIsLinkingLibrary(true);
      setLibraryError(null);
      const linkRes = await addProductsToCatalogue(
        draft.id,
        unlinkedSelectedIds
      );
      if (!linkRes.ok) {
        setIsLinkingLibrary(false);
        setLibraryError(
          linkRes.error || 'Could not add selected products to catalogue.'
        );
        return;
      }

      const reloaded = await fetchMerchantCatalogueById(draft.id);
      setIsLinkingLibrary(false);
      if (reloaded.ok && reloaded.catalogue) {
        const merged: CatalogueItem = {
          ...reloaded.catalogue,
          category: draft.category || draft.categoryHint,
          categoryHint: draft.categoryHint || draft.category,
          labelIds: draft.labelIds ?? reloaded.catalogue.labelIds,
        };
        setDraft(merged);
        onTitleUpdated(merged, false);
        setIsLibraryOpen(false);
        setSourceNotice(
          `Added ${unlinkedSelectedIds.length} ${
            unlinkedSelectedIds.length === 1 ? 'product' : 'products'
          } from Product Library.`
        );
        return;
      }
    }

    const selectedSet = new Set(unlinkedSelectedIds);
    const additions = libraryProducts
      .filter((p) => selectedSet.has(p.id))
      .map((p) => mapPortalProductToCatalogueItem(p, resolvedDefaultCurrency));

    const nextProducts = [...(draft.products ?? []), ...additions];
    const updated: CatalogueItem = {
      ...draft,
      products: nextProducts,
      productCount: nextProducts.length,
      coverImage: draft.coverImage || additions.find((p) => p.image)?.image,
      lastOpenedDate: formatCatalogueDate(),
    };
    setDraft(updated);
    setIsLibraryOpen(false);
    setSourceNotice(
      `Selected ${additions.length} ${
        additions.length === 1 ? 'product' : 'products'
      } from Library. Tap the checkmark to save catalogue.`
    );
  };

  const handleSubmitStagedUploads = async (event: FormEvent) => {
    event.preventDefault();
    if (isUploadingProducts || pendingUploads.length === 0) return;

    for (let i = 0; i < pendingUploads.length; i += 1) {
      const item = pendingUploads[i];
      if (!item.name.trim()) {
        setUploadError(`Please enter a product name for image #${i + 1}.`);
        return;
      }
      const parsedPrice = Number(item.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || item.price.trim() === '') {
        setUploadError(
          `Please enter a valid price (0 or higher) for "${item.name.trim()}".`
        );
        return;
      }
    }

    if (!isSupabaseAuthenticated) {
      const localProducts: CatalogueProduct[] = pendingUploads.map((item) => ({
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.name.trim(),
        description: item.description.trim(),
        price: Math.round(Number(item.price) * 100) / 100,
        currency: item.currency.trim().toUpperCase() || resolvedDefaultCurrency,
        sku: item.sku.trim() || undefined,
        image: item.previewUrl,
        inStock: true,
      }));
      const nextProducts = [...(draft.products ?? []), ...localProducts];
      setDraft({
        ...draft,
        products: nextProducts,
        productCount: nextProducts.length,
        coverImage: draft.coverImage || localProducts[0]?.image,
        lastOpenedDate: formatCatalogueDate(),
      });
      setPendingUploads([]);
      setUploadError(null);
      setSourceNotice(`Added ${localProducts.length} product(s) to catalogue.`);
      return;
    }

    setIsUploadingProducts(true);
    setUploadError(null);

    const savedProducts: CatalogueProduct[] = [];
    const succeededUploadIds = new Set<string>();
    const targetCatalogueIds = isPersistedInDb ? [draft.id] : [];

    for (let i = 0; i < pendingUploads.length; i += 1) {
      const item = pendingUploads[i];
      const saveRes = await createOrSaveMerchantProduct({
        name: item.name.trim(),
        description: item.description.trim(),
        sku: item.sku.trim(),
        price: Number(item.price),
        currency:
          item.currency.trim().toUpperCase() || resolvedDefaultCurrency,
        imageFile: item.file,
        catalogueIds: targetCatalogueIds,
      });

      if (!saveRes.ok || !saveRes.catalogueProduct) {
        if (succeededUploadIds.size > 0) {
          setPendingUploads((prev) => {
            const remaining: PendingUploadItem[] = [];
            for (const p of prev) {
              if (succeededUploadIds.has(p.id)) {
                URL.revokeObjectURL(p.previewUrl);
              } else {
                remaining.push(p);
              }
            }
            return remaining;
          });
          setDraft((prev) => {
            const merged = [...(prev.products ?? [])];
            for (const prod of savedProducts) {
              const idx = merged.findIndex((p) => p.id === prod.id);
              if (idx >= 0) merged[idx] = prod;
              else merged.push(prod);
            }
            return {
              ...prev,
              products: merged,
              productCount: merged.length,
              coverImage: prev.coverImage || savedProducts.find((p) => p.image)?.image,
            };
          });
        }
        setIsUploadingProducts(false);
        setUploadError(
          saveRes.error ||
            `Failed to upload image #${i + 1} (${item.name.trim()}).`
        );
        return;
      }
      succeededUploadIds.add(item.id);
      savedProducts.push(saveRes.catalogueProduct);
    }

    setIsUploadingProducts(false);
    clearPendingUploads();

    if (isPersistedInDb) {
      const reloaded = await fetchMerchantCatalogueById(draft.id);
      if (reloaded.ok && reloaded.catalogue) {
        const merged: CatalogueItem = {
          ...reloaded.catalogue,
          category: draft.category || draft.categoryHint,
          categoryHint: draft.categoryHint || draft.category,
          labelIds: draft.labelIds ?? reloaded.catalogue.labelIds,
        };
        setDraft(merged);
        onTitleUpdated(merged, false);
        setSourceNotice(
          `Uploaded ${savedProducts.length} ${
            savedProducts.length === 1 ? 'product' : 'products'
          } to Supabase Storage.`
        );
        return;
      }
    }

    // Merge deduplicated by product ID into local draft until catalogue is saved
    const mergedProducts = [...(draft.products ?? [])];
    for (const prod of savedProducts) {
      const idx = mergedProducts.findIndex((p) => p.id === prod.id);
      if (idx >= 0) {
        mergedProducts[idx] = prod;
      } else {
        mergedProducts.push(prod);
      }
    }

    const updated: CatalogueItem = {
      ...draft,
      products: mergedProducts,
      productCount: mergedProducts.length,
      coverImage:
        draft.coverImage || savedProducts.find((p) => p.image)?.image,
      lastOpenedDate: formatCatalogueDate(),
    };
    setDraft(updated);
    if (isPersistedInDb) {
      onTitleUpdated(updated, false);
    }
    setSourceNotice(
      `Uploaded ${savedProducts.length} ${
        savedProducts.length === 1 ? 'product' : 'products'
      }. Tap the top-right checkmark to save your catalogue.`
    );
  };

  const openManualAddModal = () => {
    setNewProductName('');
    setNewProductPrice('');
    setNewProductCurrency(resolvedDefaultCurrency);
    setNewProductSku('');
    setNewProductDescription('');
    setNewProductImage('');
    setNewProductFile(null);
    setNewProductFilePreview(null);
    setProductFormError(null);
    setIsAddProductOpen(true);
  };

  const handleSourceClick = (sourceId: ProductSourceType) => {
    setSaveError(null);

    if (sourceId === 'computer') {
      if (isSupabaseAuthenticated) {
        computerInputRef.current?.click();
      } else {
        computerInputRef.current?.click();
      }
      return;
    }

    if (sourceId === 'gallery') {
      galleryInputRef.current?.click();
      return;
    }

    if (sourceId === 'camera') {
      setCameraError(null);
      setIsCameraOpen(true);
      return;
    }

    if (sourceId === 'library') {
      void handleOpenLibrary();
      return;
    }

    openManualAddModal();
  };

  const handleManualImageFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const check = validateProductImageFile(file);
    if (!check.ok) {
      setProductFormError(check.error);
      return;
    }
    setProductFormError(null);
    setNewProductFile(file);
    setNewProductFilePreview(URL.createObjectURL(file));
    if (!newProductName.trim()) {
      setNewProductName(deriveProductNameFromFile(file.name));
    }
  };

  const handleAddProductSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmittingProduct) return;

    const trimmedName = newProductName.trim();
    const price = Number(newProductPrice);
    if (!trimmedName) {
      setProductFormError('Please enter a product name.');
      return;
    }
    if (!Number.isFinite(price) || price < 0 || newProductPrice.trim() === '') {
      setProductFormError('Please enter a valid price (0 or greater).');
      return;
    }

    if (!isSupabaseAuthenticated) {
      const newProduct: CatalogueProduct = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        description: newProductDescription.trim(),
        price: Math.round(price * 100) / 100,
        currency:
          newProductCurrency.trim().toUpperCase() || resolvedDefaultCurrency,
        sku: newProductSku.trim() || undefined,
        image: newProductFilePreview || newProductImage.trim() || undefined,
        inStock: true,
      };

      const nextProducts = [...(draft.products ?? []), newProduct];
      const updated: CatalogueItem = {
        ...draft,
        products: nextProducts,
        productCount: nextProducts.length,
        coverImage: draft.coverImage || newProduct.image,
        lastOpenedDate: formatCatalogueDate(),
      };
      setDraft(updated);
      if (isPersistedInDb) {
        onTitleUpdated(updated, false);
      }
      setIsAddProductOpen(false);
      setSourceNotice(`Added "${newProduct.name}" to catalogue.`);
      return;
    }

    setIsSubmittingProduct(true);
    setProductFormError(null);

    const saveRes = await createOrSaveMerchantProduct({
      name: trimmedName,
      description: newProductDescription.trim(),
      sku: newProductSku.trim(),
      price,
      currency:
        newProductCurrency.trim().toUpperCase() || resolvedDefaultCurrency,
      imageFile: newProductFile,
      imageUrl: newProductFile ? undefined : newProductImage.trim() || undefined,
      catalogueIds: isPersistedInDb ? [draft.id] : [],
    });

    setIsSubmittingProduct(false);

    if (!saveRes.ok || !saveRes.catalogueProduct) {
      setProductFormError(
        saveRes.error || 'Could not save product to Supabase.'
      );
      return;
    }

    const savedProd = saveRes.catalogueProduct;
    const currentList = [...(draft.products ?? [])];
    const existingIndex = currentList.findIndex((p) => p.id === savedProd.id);
    if (existingIndex >= 0) {
      currentList[existingIndex] = savedProd;
    } else {
      currentList.push(savedProd);
    }

    const updated: CatalogueItem = {
      ...draft,
      products: currentList,
      productCount: currentList.length,
      coverImage: draft.coverImage || savedProd.image,
      lastOpenedDate: formatCatalogueDate(),
    };

    setDraft(updated);
    if (isPersistedInDb) {
      onTitleUpdated(updated, false);
    }
    setIsAddProductOpen(false);
    setNewProductFile(null);
    setNewProductFilePreview(null);
    setSourceNotice(
      saveRes.reusedExisting
        ? `Linked existing product "${savedProd.name}" (matching SKU) to catalogue.`
        : `Saved "${savedProd.name}" to Product Library & catalogue.`
    );
  };

  const handleRemoveProduct = async (productId: string) => {
    if (isSupabaseAuthenticated && isPersistedInDb) {
      const res = await removeProductFromCatalogue(draft.id, productId);
      if (!res.ok) {
        setSaveError(
          res.error || 'Unable to remove product from this catalogue.'
        );
        return;
      }
    }

    const nextProducts = (draft.products ?? []).filter((p) => p.id !== productId);
    const updated: CatalogueItem = {
      ...draft,
      products: nextProducts,
      productCount: nextProducts.length,
      lastOpenedDate: formatCatalogueDate(),
    };
    setDraft(updated);
    if (isPersistedInDb) {
      onTitleUpdated(updated, false);
    }
    setSourceNotice('Product removed from this catalogue.');
  };

  const handleConfirmDeleteCatalogue = async () => {
    if (isDeletingCatalogue) return;

    if (!isPersistedInDb) {
      setIsDeleteConfirmOpen(false);
      onBack();
      return;
    }

    setIsDeletingCatalogue(true);
    try {
      if (onDeleteCatalogue) {
        const res = await onDeleteCatalogue(draft.id);
        if (res && !res.ok) {
          setSaveError(res.error || 'Could not delete catalogue.');
          setIsDeleteConfirmOpen(false);
          return;
        }
      } else if (isSupabaseAuthenticated) {
        const res = await deleteMerchantCatalogues([draft.id]);
        if (!res.ok) {
          setSaveError(res.error || 'Could not delete catalogue.');
          setIsDeleteConfirmOpen(false);
          return;
        }
      }
      setIsDeleteConfirmOpen(false);
      onBack();
    } finally {
      setIsDeletingCatalogue(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Hidden Native Pickers for Computer, Gallery, and Mobile Camera Fallback */}
      <input
        ref={computerInputRef}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_INPUT}
        onChange={(e) => handleFileInputSelected(e, 'computer')}
        className="hidden"
        aria-hidden="true"
      />
      <input
        ref={galleryInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => handleFileInputSelected(e, 'gallery')}
        className="hidden"
        aria-hidden="true"
      />
      <input
        ref={cameraCaptureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          setIsCameraOpen(false);
          stopCameraStream();
          handleFileInputSelected(e, 'camera');
        }}
        className="hidden"
        aria-hidden="true"
      />

      {/* Top Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Left: Back Arrow + Title + Pencil + Product Count */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to dashboard"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenTitleDialog}
                  className="min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] rounded-md"
                >
                  <h1
                    className={`font-display text-base sm:text-lg font-bold tracking-tight truncate ${
                      hasTitle ? 'text-white' : 'text-[#94A3B8]'
                    }`}
                  >
                    {hasTitle ? trimmedTitle : 'Type catalogue title'}
                  </h1>
                </button>

                <button
                  type="button"
                  onClick={handleOpenTitleDialog}
                  aria-label="Edit catalogue title"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#00C6E8] transition-colors hover:bg-[#12203A] hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs font-medium tabular-nums text-[#94A3B8]">
                {draft.productCount}{' '}
                {draft.productCount === 1 ? 'product' : 'products'}
                {isLoadingDetails ? ' · Loading...' : ''}
              </p>
            </div>
          </div>

          {/* Right: Save / Done Checkmark + Three-Dot Menu */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void handleDoneClick()}
              disabled={isSavingCatalogue}
              aria-label="Save catalogue"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-[0_8px_20px_-6px_rgba(0,198,232,0.55)] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-95 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {isSavingCatalogue ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-label="Catalogue options"
                aria-expanded={isMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
              >
                <MoreVertical className="h-5 w-5" aria-hidden="true" />
              </button>

              {isMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#1B2E52] bg-[#0D1729] p-1.5 shadow-2xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleOpenTitleDialog}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
                  >
                    <Pencil className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Edit Catalogue Title</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMenuOpen(false);
                      setIsAssignLabelsOpen(true);
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 text-left text-sm font-medium text-white transition-colors hover:bg-[#142340] hover:text-[#00C6E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] whitespace-nowrap"
                  >
                    <Tag className="h-4 w-4 shrink-0 text-[#00C6E8]" aria-hidden="true" />
                    <span>Assign Labels</span>
                  </button>
                  {(isPersistedInDb || onDeleteCatalogue) && (
                    <>
                      <div className="my-1 border-t border-[#1B2E52]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsMenuOpen(false);
                          setIsDeleteConfirmOpen(true);
                        }}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 text-left text-sm font-medium text-rose-300 transition-colors hover:bg-rose-950/50 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap"
                      >
                        <Trash2 className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                        <span>Delete Catalogue</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between px-4 py-6 sm:px-6">
        {/* Validation / Backend Error Banner */}
        {saveError ? (
          <div
            role="alert"
            className="mx-auto flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-xs sm:text-sm text-rose-100 shadow-lg"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <AlertCircle
                className="h-4 w-4 shrink-0 text-rose-300"
                aria-hidden="true"
              />
              <span>{saveError}</span>
            </div>
            {!hasTitle ? (
              <button
                type="button"
                onClick={handleOpenTitleDialog}
                className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-3 text-xs font-semibold text-white whitespace-nowrap hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Add Title
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSaveError(null)}
                aria-label="Dismiss error"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-200 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div />
        )}

        {/* Products List OR Empty Catalogue Illustration */}
        {(draft.products?.length ?? 0) > 0 ? (
          <section aria-label="Catalogue products" className="my-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-white">
                Products ({draft.products?.length ?? 0})
              </h2>
              <button
                type="button"
                onClick={openManualAddModal}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Product</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(draft.products ?? []).map((product) => (
                <article
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 p-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#081020]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package
                          className="h-5 w-5 text-[#00C6E8]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-bold tabular-nums text-[#00C6E8]">
                        {formatMoney(
                          product.price,
                          product.currency || resolvedDefaultCurrency
                        )}
                      </p>
                      {product.sku && (
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#94A3B8]">
                          SKU: {product.sku}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentLinkPrefill({
                          catalogueId: draft.id,
                          productId: product.id,
                          productName: product.name,
                          productImage: product.image,
                          unitPrice: product.price,
                        })
                      }
                      aria-label={`Create payment link for ${product.name}`}
                      title="Create Payment Link"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#00C6E8]/40 bg-[#1261FF]/15 text-[#00C6E8] transition-colors hover:bg-[#1261FF]/30 hover:text-white"
                    >
                      <Link2 className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRemoveProduct(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B2E52] bg-[#081020] text-[#94A3B8] transition-colors hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section
            aria-label="Empty catalogue"
            className="mx-auto my-auto flex max-w-sm flex-col items-center py-8 text-center"
          >
            {/* KivoSell Empty Catalogue Illustration */}
            <div className="relative mb-6 flex h-36 w-36 items-center justify-center rounded-3xl border border-[#1B2E52] bg-[#0D1729]/90 shadow-[0_18px_48px_-20px_rgba(0,198,232,0.35)]">
              <svg
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-24 w-24"
                aria-hidden="true"
              >
                <rect
                  x="18"
                  y="26"
                  width="62"
                  height="74"
                  rx="10"
                  fill="#081020"
                  stroke="#1E355E"
                  strokeWidth="2.5"
                />
                <rect
                  x="38"
                  y="18"
                  width="64"
                  height="78"
                  rx="10"
                  fill="#0D1729"
                  stroke="url(#kivosellEmptyCatalogGrad)"
                  strokeWidth="2.5"
                />
                <rect
                  x="50"
                  y="32"
                  width="40"
                  height="26"
                  rx="6"
                  fill="#1261FF"
                  fillOpacity="0.18"
                  stroke="#00C6E8"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                <path
                  d="M57 51L65 42L72 48L77 43L83 51"
                  stroke="#00C6E8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect
                  x="50"
                  y="67"
                  width="36"
                  height="6"
                  rx="3"
                  fill="#1E355E"
                />
                <rect
                  x="50"
                  y="79"
                  width="24"
                  height="6"
                  rx="3"
                  fill="#1261FF"
                  fillOpacity="0.5"
                />
                <defs>
                  <linearGradient
                    id="kivosellEmptyCatalogGrad"
                    x1="38"
                    y1="18"
                    x2="102"
                    y2="96"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#1261FF" />
                    <stop offset="1" stopColor="#00C6E8" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              This is an empty catalogue
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
              Add products from either your camera, gallery pictures or product
              library to begin building your catalogue.
            </p>
          </section>
        )}

        {/* Source click notice */}
        {sourceNotice ? (
          <div
            role="status"
            className="mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-[#00C6E8]/40 bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-xl"
          >
            <span className="min-w-0 flex-1">{sourceNotice}</span>
            <button
              type="button"
              onClick={() => setSourceNotice(null)}
              aria-label="Dismiss notice"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div />
        )}
      </main>

      {/* Bottom Product Source Panel */}
      <footer className="pb-safe sticky bottom-0 z-20 border-t border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6">
          <p className="mb-3 text-center text-[11px] font-bold tracking-[0.14em] text-[#94A3B8]">
            ADD PRODUCTS FROM
          </p>

          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {PRODUCT_SOURCES.map((source) => {
              const Icon = source.icon;
              return (
                <button
                  key={source.id}
                  type="button"
                  onClick={() => handleSourceClick(source.id)}
                  className="group flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#1B2E52] bg-[#0D1729] px-1.5 py-2.5 transition-[border-color,background-color,transform] duration-150 hover:border-[#00C6E8]/55 hover:bg-[#12203B] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1261FF]/20 to-[#00C6E8]/15 text-[#00C6E8] transition-colors group-hover:from-[#1261FF]/30 group-hover:to-[#00C6E8]/25">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold tracking-wider text-[#CBD5E1] group-hover:text-white whitespace-nowrap">
                    {source.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </footer>

      {/* Edit Catalogue Title Dialog */}
      <EditCatalogueTitleDialog
        isOpen={isTitleDialogOpen}
        initialTitle={draft.name}
        initialCategory={draft.category || draft.categoryHint || ''}
        onClose={() => setIsTitleDialogOpen(false)}
        onSave={(title, category) => void handleSaveTitle(title, category)}
      />

      {/* Delete Catalogue Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-catalogue-confirm-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020612]/80 p-4 backdrop-blur-sm"
          onClick={() => !isDeletingCatalogue && setIsDeleteConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#1B2E52] bg-[#0D1729] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="delete-catalogue-confirm-title"
              className="font-display text-lg font-bold text-white"
            >
              Delete Catalogue?
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#94A3B8]">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-white">
                {trimmedTitle || 'this catalogue'}
              </span>
              ? Your products will remain saved in your Product Library.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeletingCatalogue}
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingCatalogue}
                onClick={() => void handleConfirmDeleteCatalogue()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {isDeletingCatalogue && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Labels Modal inside Editor */}
      <AssignCatalogueLabelsModal
        catalogue={isAssignLabelsOpen ? draft : null}
        labels={availableLabels}
        onClose={() => setIsAssignLabelsOpen(false)}
        onSaveLabels={(catId, labelIds) => {
          saveUiCatalogueLabelsForId(catId, labelIds);
          const updated: CatalogueItem = {
            ...draft,
            labelIds,
            lastOpenedDate: formatCatalogueDate(),
          };
          setDraft(updated);
          if (isPersistedInDb) {
            onTitleUpdated(updated, false);
          }
          setSourceNotice('Catalogue labels updated.');
        }}
        onOpenCreateLabel={
          onCreateLabel ? () => setIsCreateLabelOpen(true) : undefined
        }
      />

      {onCreateLabel && (
        <CreateLabelModal
          isOpen={isCreateLabelOpen}
          existingLabels={availableLabels}
          onClose={() => setIsCreateLabelOpen(false)}
          onCreateLabel={onCreateLabel}
        />
      )}

      {/* Staged Image Upload Modal (Computer / Gallery / Camera) */}
      {pendingUploads.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="staged-upload-heading"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !isUploadingProducts && clearPendingUploads()}
        >
          <form
            onSubmit={(e) => void handleSubmitStagedUploads(e)}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1B2E52] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="staged-upload-heading"
                  className="font-display text-lg font-bold text-white"
                >
                  {uploadModalSource === 'camera'
                    ? 'Save Captured Product'
                    : uploadModalSource === 'gallery'
                      ? 'Add Products from Gallery'
                      : 'Add Products from Computer'}
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Images upload securely to Supabase Storage and link to your
                  catalogue.
                </p>
              </div>
              <button
                type="button"
                disabled={isUploadingProducts}
                onClick={clearPendingUploads}
                aria-label="Close modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              {pendingUploads.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#1B2E52] bg-[#081020] p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#1E355E] bg-[#050B18]">
                      <img
                        src={item.previewUrl}
                        alt={item.name || `Selected image ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-[#00C6E8]">
                          {item.file.name}
                        </span>
                        <button
                          type="button"
                          disabled={isUploadingProducts}
                          onClick={() => {
                            URL.revokeObjectURL(item.previewUrl);
                            setPendingUploads((prev) =>
                              prev.filter((p) => p.id !== item.id)
                            );
                          }}
                          className="text-xs font-semibold text-rose-300 hover:text-rose-200"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#94A3B8]">
                            Product Name
                          </label>
                          <input
                            type="text"
                            required
                            value={item.name}
                            onChange={(e) =>
                              setPendingUploads((prev) =>
                                prev.map((p) =>
                                  p.id === item.id
                                    ? { ...p, name: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="Product name"
                            className="mt-1 h-10 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#94A3B8]">
                            Price ({item.currency})
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={item.price}
                            onChange={(e) =>
                              setPendingUploads((prev) =>
                                prev.map((p) =>
                                  p.id === item.id
                                    ? { ...p, price: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="999"
                            className="mt-1 h-10 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs sm:text-sm tabular-nums text-white focus:border-[#00C6E8] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#94A3B8]">
                            SKU (Optional)
                          </label>
                          <input
                            type="text"
                            value={item.sku}
                            onChange={(e) =>
                              setPendingUploads((prev) =>
                                prev.map((p) =>
                                  p.id === item.id
                                    ? { ...p, sku: e.target.value }
                                    : p
                                )
                              )
                            }
                            placeholder="e.g. SKU-101"
                            className="mt-1 h-10 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 font-mono text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#94A3B8]">
                            Currency
                          </label>
                          <input
                            type="text"
                            maxLength={6}
                            value={item.currency}
                            onChange={(e) =>
                              setPendingUploads((prev) =>
                                prev.map((p) =>
                                  p.id === item.id
                                    ? {
                                        ...p,
                                        currency: e.target.value.toUpperCase(),
                                      }
                                    : p
                                )
                              )
                            }
                            className="mt-1 h-10 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#94A3B8]">
                          Description (Optional)
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            setPendingUploads((prev) =>
                              prev.map((p) =>
                                p.id === item.id
                                  ? { ...p, description: e.target.value }
                                  : p
                              )
                            )
                          }
                          placeholder="Short product description"
                          className="mt-1 h-10 w-full rounded-xl border border-[#1B2E52] bg-[#0D1729] px-3 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {uploadError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  {uploadError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#1B2E52] bg-[#091224] px-5 py-4 sm:px-6">
              <button
                type="button"
                disabled={isUploadingProducts}
                onClick={clearPendingUploads}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploadingProducts}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white disabled:opacity-60"
              >
                {isUploadingProducts && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isUploadingProducts
                    ? 'Uploading...'
                    : `Upload & Save ${pendingUploads.length} ${
                        pendingUploads.length === 1 ? 'Product' : 'Products'
                      }`}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Camera Capture Modal */}
      {isCameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-capture-heading"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => {
            stopCameraStream();
            setIsCameraOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="camera-capture-heading"
                className="font-display text-lg font-bold text-white"
              >
                Capture Product Photo
              </h2>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setIsCameraOpen(false);
                }}
                aria-label="Close camera"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[#1B2E52] bg-[#050B18]">
              {cameraError ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 p-5 text-center">
                  <Camera
                    className="h-8 w-8 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                  <p className="text-xs sm:text-sm text-rose-200">
                    {cameraError}
                  </p>
                </div>
              ) : (
                <div className="relative aspect-[4/3] w-full bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  {!isCameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#050B18]/80 text-xs text-[#94A3B8]">
                      Starting camera...
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => cameraCaptureInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-white"
              >
                <Upload className="h-4 w-4 text-[#00C6E8]" aria-hidden="true" />
                <span>Take Photo with Device</span>
              </button>

              {!cameraError && (
                <button
                  type="button"
                  disabled={!isCameraReady}
                  onClick={handleCaptureCameraFrame}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Product Library Modal */}
      {isLibraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-library-heading"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !isLinkingLibrary && setIsLibraryOpen(false)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1B2E52] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="product-library-heading"
                  className="font-display text-lg font-bold text-white"
                >
                  Select from Product Library
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Add existing products to this catalogue without duplicating
                  them.
                </p>
              </div>
              <button
                type="button"
                disabled={isLinkingLibrary}
                onClick={() => setIsLibraryOpen(false)}
                aria-label="Close library"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-[#1B2E52] px-5 py-3 sm:px-6">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Search products by name, SKU, or description..."
                  className="h-10 w-full rounded-xl border border-[#1B2E52] bg-[#081020] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {isLoadingLibrary ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#94A3B8]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#00C6E8]" />
                  <span>Loading your Product Library...</span>
                </div>
              ) : libraryError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-200"
                >
                  {libraryError}
                </p>
              ) : filteredLibraryProducts.length === 0 ? (
                <div className="py-12 text-center">
                  <Package
                    className="mx-auto h-8 w-8 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-white">
                    {libraryProducts.length === 0
                      ? 'Your Product Library is empty'
                      : 'No matching products'}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    Use Computer, Camera, or Gallery to upload your first
                    product.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredLibraryProducts.map((prod) => {
                    const alreadyLinked = existingProductIdSet.has(prod.id);
                    const isChecked =
                      alreadyLinked || selectedLibraryIds.includes(prod.id);
                    const imgUrl =
                      prod.images.find((i) => i.isPrimary)?.url ||
                      prod.images[0]?.url;

                    return (
                      <button
                        key={prod.id}
                        type="button"
                        disabled={alreadyLinked}
                        onClick={() => {
                          setSelectedLibraryIds((prev) =>
                            prev.includes(prod.id)
                              ? prev.filter((id) => id !== prod.id)
                              : [...prev, prod.id]
                          );
                        }}
                        className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                          alreadyLinked
                            ? 'border-[#1B2E52] bg-[#081020]/60 opacity-65 cursor-default'
                            : isChecked
                              ? 'border-[#00C6E8] bg-[#12203B]'
                              : 'border-[#1B2E52] bg-[#081020] hover:border-[#00C6E8]/45'
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            isChecked
                              ? 'border-[#00C6E8] bg-[#00C6E8] text-[#050B18]'
                              : 'border-[#334155] bg-[#050B18]'
                          }`}
                        >
                          {isChecked && (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          )}
                        </div>

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1E355E] bg-[#050B18]">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={prod.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package
                              className="h-5 w-5 text-[#00C6E8]"
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-white">
                              {prod.name}
                            </p>
                            <span className="shrink-0 text-xs font-bold tabular-nums text-[#00C6E8]">
                              {formatMoney(
                                prod.sellingPrice,
                                prod.currency || resolvedDefaultCurrency
                              )}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                            {prod.sku && (
                              <span className="font-mono">SKU: {prod.sku}</span>
                            )}
                            {prod.description && (
                              <span className="truncate max-w-[260px]">
                                {prod.description}
                              </span>
                            )}
                            {alreadyLinked && (
                              <span className="font-semibold text-emerald-400">
                                Already in catalogue
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#1B2E52] bg-[#091224] px-5 py-4 sm:px-6">
              <span className="text-xs font-medium text-[#94A3B8] tabular-nums">
                {selectedLibraryIds.length}{' '}
                {selectedLibraryIds.length === 1 ? 'product' : 'products'}{' '}
                selected
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isLinkingLibrary}
                  onClick={() => setIsLibraryOpen(false)}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1B2E52] bg-[#081020] px-4 text-xs sm:text-sm font-semibold text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    isLinkingLibrary || selectedLibraryIds.length === 0
                  }
                  onClick={() => void handleConfirmLibrarySelection()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50"
                >
                  {isLinkingLibrary && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Add Selected to Catalogue</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Modal (Manual entry / optional file or URL) */}
      {isAddProductOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-product-heading"
          className="fixed inset-0 z-[65] flex items-end justify-center bg-[#020612]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !isSubmittingProduct && setIsAddProductOpen(false)}
        >
          <div
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="add-product-heading"
                className="font-display text-lg font-bold text-white"
              >
                Add Product
              </h2>
              <button
                type="button"
                disabled={isSubmittingProduct}
                onClick={() => setIsAddProductOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleAddProductSubmit(e)}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label
                  htmlFor="prod-name-input"
                  className="block text-xs font-semibold text-[#94A3B8]"
                >
                  Product Name
                </label>
                <input
                  id="prod-name-input"
                  type="text"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="e.g. Banarasi Silk Saree"
                  autoFocus
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label
                    htmlFor="prod-price-input"
                    className="block text-xs font-semibold text-[#94A3B8]"
                  >
                    Price ({newProductCurrency || resolvedDefaultCurrency})
                  </label>
                  <input
                    id="prod-price-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    placeholder="999"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm tabular-nums text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-currency-input"
                    className="block text-xs font-semibold text-[#94A3B8]"
                  >
                    Currency
                  </label>
                  <input
                    id="prod-currency-input"
                    type="text"
                    maxLength={6}
                    value={newProductCurrency}
                    onChange={(e) =>
                      setNewProductCurrency(e.target.value.toUpperCase())
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3 text-sm uppercase text-white focus:border-[#00C6E8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-sku-input"
                  className="block text-xs font-semibold text-[#94A3B8]"
                >
                  SKU (Optional)
                </label>
                <input
                  id="prod-sku-input"
                  type="text"
                  value={newProductSku}
                  onChange={(e) => setNewProductSku(e.target.value)}
                  placeholder="e.g. BSS-01"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-desc-input"
                  className="block text-xs font-semibold text-[#94A3B8]"
                >
                  Description (Optional)
                </label>
                <textarea
                  id="prod-desc-input"
                  rows={2}
                  value={newProductDescription}
                  onChange={(e) => setNewProductDescription(e.target.value)}
                  placeholder="Short product details"
                  className="mt-1.5 w-full rounded-xl border border-[#1B2E52] bg-[#081020] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="prod-image-input"
                    className="block text-xs font-semibold text-[#94A3B8]"
                  >
                    Product Image (Upload or URL)
                  </label>
                  <input
                    ref={manualFileInputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_INPUT}
                    onChange={handleManualImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => manualFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00C6E8] hover:underline"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload File</span>
                  </button>
                </div>

                {newProductFilePreview ? (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#1B2E52] bg-[#081020] p-2">
                    <img
                      src={newProductFilePreview}
                      alt="Selected product"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs text-white">
                      {newProductFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNewProductFile(null);
                        setNewProductFilePreview(null);
                      }}
                      className="text-xs font-semibold text-rose-300"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    id="prod-image-input"
                    type="url"
                    value={newProductImage}
                    onChange={(e) => setNewProductImage(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#1B2E52] bg-[#081020] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                  />
                )}
              </div>

              {productFormError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {productFormError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingProduct}
                  onClick={() => setIsAddProductOpen(false)}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-[#1B2E52] bg-[#081020] px-5 text-sm font-semibold text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProduct}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {isSubmittingProduct && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>Add Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Payment Link from Product Modal */}
      <CreatePaymentLinkModal
        isOpen={Boolean(paymentLinkPrefill)}
        businessId={businessId}
        catalogues={[draft]}
        prefillProduct={paymentLinkPrefill}
        onClose={() => setPaymentLinkPrefill(null)}
        onCreated={(link) => {
          setSourceNotice(`Payment link created (${link.linkCode.toUpperCase()}).`);
        }}
        onViewLinks={
          onViewPaymentLinks
            ? (created) => {
                setPaymentLinkPrefill(null);
                onViewPaymentLinks(created);
              }
            : undefined
        }
      />
    </div>
  );
}
