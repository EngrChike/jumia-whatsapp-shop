import React, { useState, useEffect } from 'react';
import { supabase } from './utils/supabaseClient';
import {
  Trash2,
  Pencil,
  LogOut,
  Users,
  Package,
  Phone,
  X,
  Layers,
  Eye,
  Archive,
  RotateCcw,
  Lock,
  Unlock,
  Calendar,
  Bell,
  FileImage,
  Plus,
  CheckCircle2,
  Tag
} from 'lucide-react';

// Extracted baseline items from Z. IKENNA GLOBAL RESOURCES cash invoice (18-11-2026, Total ₦5,325,000)
const SAMPLE_IKENNA_INVOICE_ITEMS = [
  { name: 'Glutathione Injection Lotion Mixed', description: 'Invoice line: 10 ctns @ ₦30,000', qty: 10, costPrice: 30000, price: 38000, image_url: '' },
  { name: 'Glutathione Injection Comprime Lotion', description: 'Invoice line: 2 ctns @ ₦32,000', qty: 2, costPrice: 32000, price: 40000, image_url: '' },
  { name: 'Skin Doctor Kojiglow Lotion', description: 'Invoice line: 2 ctns @ ₦50,000', qty: 2, costPrice: 50000, price: 62000, image_url: '' },
  { name: 'Skin Doctor Kojiglow Baby Lotion', description: 'Invoice line: 2 ctns @ ₦50,000', qty: 2, costPrice: 50000, price: 62000, image_url: '' },
  { name: 'Skin Doctor Serum Black', description: 'Invoice line: 3 ctns @ ₦60,000', qty: 3, costPrice: 60000, price: 75000, image_url: '' },
  { name: 'Gly Skin Face Cream', description: 'Invoice line: 2 ctns @ ₦110,000', qty: 2, costPrice: 110000, price: 130000, image_url: '' },
  { name: 'Skin Magnet Lotion', description: 'Invoice line: 10 ctns @ ₦23,000', qty: 10, costPrice: 23000, price: 30000, image_url: '' },
  { name: 'Gluta Klinky Lotion Mixed', description: 'Invoice line: 6 ctns @ ₦37,000', qty: 6, costPrice: 37000, price: 46000, image_url: '' },
  { name: 'Kidz & More Soap', description: 'Invoice line: 3 ctns @ ₦50,000', qty: 3, costPrice: 50000, price: 62000, image_url: '' },
  { name: 'Kojic Acid Shower Gel', description: 'Invoice line: 2 ctns @ ₦90,000', qty: 2, costPrice: 90000, price: 110000, image_url: '' },
  { name: 'Almond White VC Lotion', description: 'Invoice line: 4 ctns @ ₦38,000', qty: 4, costPrice: 38000, price: 48000, image_url: '' },
  { name: '7+7 Shower Gel Mixed', description: 'Invoice line: 4 ctns @ ₦97,000', qty: 4, costPrice: 97000, price: 118000, image_url: '' },
  { name: 'Skin Doctor Shower Gel', description: 'Invoice line: 5 ctns @ ₦97,000', qty: 5, costPrice: 97000, price: 118000, image_url: '' },
  { name: 'Seriously White Lotion', description: 'Invoice line: 3 ctns @ ₦70,000', qty: 3, costPrice: 70000, price: 88000, image_url: '' },
  { name: 'Skin Doctor Toner Big', description: 'Invoice line: 2 ctns @ ₦130,000', qty: 2, costPrice: 130000, price: 155000, image_url: '' },
  { name: 'Skin Doctor Toner Small', description: 'Invoice line: 2 ctns @ ₦110,000', qty: 2, costPrice: 110000, price: 135000, image_url: '' },
  { name: 'Bloom Glow Lotion', description: 'Invoice line: 2 ctns @ ₦100,000', qty: 2, costPrice: 100000, price: 120000, image_url: '' },
  { name: 'Aqua Glow Lotion', description: 'Invoice line: 2 ctns @ ₦75,000', qty: 2, costPrice: 75000, price: 92000, image_url: '' },
  { name: 'Disaar Body Oil', description: 'Invoice line: 1 ctn @ ₦145,000', qty: 1, costPrice: 145000, price: 170000, image_url: '' },
  { name: 'Face Fact Vit C Serum', description: 'Invoice line: 1 box @ ₦38,000', qty: 1, costPrice: 38000, price: 48000, image_url: '' },
  { name: 'Skin Doctor Lotion Mixed', description: 'Invoice line: 7 ctns @ ₦62,000', qty: 7, costPrice: 62000, price: 78000, image_url: '' },
  { name: 'Skin Doctor Face Cream', description: 'Invoice line: 3 ctns @ ₦80,000', qty: 3, costPrice: 80000, price: 98000, image_url: '' },
  { name: 'Kidz & More Organic Lotion', description: 'Invoice line: 3 ctns @ ₦33,000', qty: 3, costPrice: 33000, price: 42000, image_url: '' },
  { name: 'Kidz & More VC Lotion', description: 'Invoice line: 3 ctns @ ₦33,000', qty: 3, costPrice: 33000, price: 42000, image_url: '' },
  { name: '7+7 Lotion Mixed', description: 'Invoice line: 3 ctns @ ₦115,000', qty: 3, costPrice: 115000, price: 138000, image_url: '' }
];

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80';

const normalizeItemKey = (str = '') =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export default function AdminApp() {
  const [session, setSession] = useState(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory', 'customers', or 'storefront'
  const [products, setProducts] = useState([]);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  // Bank App Security States & Secure Password Modal
  const [isFiguresHidden, setIsFiguresHidden] = useState(true);
  const [unlockedCustomers, setUnlockedCustomers] = useState({});

  // Secure Password Modal States
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [modalPasswordInput, setModalPasswordInput] = useState('');
  const [unlockTarget, setUnlockTarget] = useState(null);

  // Single Product Form States
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [initialQuantity, setInitialQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [batch, setBatch] = useState('BATCH-B');
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // JPG Invoice Upload & New Batch Staging States
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoicePreviewUrl, setInvoicePreviewUrl] = useState('');
  const [invoiceBatchCode, setInvoiceBatchCode] = useState('BATCH-B');
  const [oldBatchToArchive, setOldBatchToArchive] = useState('ALL_ACTIVE');
  const [invoiceTextLines, setInvoiceTextLines] = useState('');
  const [stagedBatchItems, setStagedBatchItems] = useState([]);
  const [publishingBatch, setPublishingBatch] = useState(false);

  // Customer Ledger States
  const [customers, setCustomers] = useState([]);
  const [ledgerBatchFilter, setLedgerBatchFilter] = useState('ALL');
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editingSale, setEditingSale] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);

  const [ledgerForm, setLedgerForm] = useState({
    customerId: '',
    newName: '',
    newPhone: '',
    initialPaid: ''
  });

  // Cart Holder States
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem('akuDonCart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });
  const [cartProductId, setCartProductId] = useState('');
  const [cartQty, setCartQty] = useState('1');

  const [paymentForm, setPaymentForm] = useState({ amount: '', customerId: null });

  useEffect(() => {
    localStorage.setItem('akuDonCart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchProducts();
        fetchCustomersFromSupabase();
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchProducts();
        fetchCustomersFromSupabase();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (invoicePreviewUrl) URL.revokeObjectURL(invoicePreviewUrl);
    };
  }, [invoicePreviewUrl]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) setProducts(data);
    } catch (err) {
      console.error('Erreur produits:', err);
    }
  };

  const fetchCustomersFromSupabase = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*, customer_history(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        const formatted = data.map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          totalDebt: c.total_debt || 0,
          history: c.customer_history ? c.customer_history.sort((a, b) => b.id - a.id) : []
        }));
        setCustomers(formatted);
      }
    } catch (err) {
      console.error('Erreur chargement clients Supabase:', err.message);
    }
  };

  // Current active selling price map by normalized item name so remaining old-batch stock
  // displays and sells at the newest batch's selling price
  const currentPriceByItemName = React.useMemo(() => {
    const map = {};
    const sorted = [...products].sort((a, b) => {
      const aArch = a.is_archived ? 1 : 0;
      const bArch = b.is_archived ? 1 : 0;
      if (aArch !== bArch) return aArch - bArch;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    for (const p of sorted) {
      const key = normalizeItemKey(p.name);
      if (key && map[key] === undefined && p.price !== undefined && p.price !== null) {
        map[key] = parseFloat(p.price) || 0;
      }
    }
    return map;
  }, [products]);

  const getCurrentEffectivePrice = (product) => {
    const key = normalizeItemKey(product?.name);
    if (key && currentPriceByItemName[key] !== undefined) {
      return currentPriceByItemName[key];
    }
    return parseFloat(product?.price) || 0;
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: adminEmail,
        password: adminPassword
      });
      if (error) setAuthError(error.message);
      else {
        setAdminEmail('');
        setAdminPassword('');
      }
    } catch {
      setAuthError('Erreur inattendue.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => await supabase.auth.signOut();

  // SECURE MODAL HANDLERS
  const openPasswordModal = (target) => {
    setUnlockTarget(target);
    setModalPasswordInput('');
    setIsPasswordModalOpen(true);
  };

  const handleConfirmPasswordVerification = async (e) => {
    e.preventDefault();
    if (!modalPasswordInput) return;

    if (!session?.user?.email) {
      alert('Erreur de session admin.');
      setIsPasswordModalOpen(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: modalPasswordInput
      });

      if (error) {
        alert('Mot de passe incorrect !');
        return;
      }

      if (unlockTarget === 'figures') {
        setIsFiguresHidden(false);
      } else {
        setUnlockedCustomers((prev) => ({ ...prev, [unlockTarget]: true }));
      }

      setIsPasswordModalOpen(false);
      setModalPasswordInput('');
      setUnlockTarget(null);
    } catch {
      alert('Erreur de vérification.');
    }
  };

  const toggleHideFigures = () => {
    if (isFiguresHidden) {
      openPasswordModal('figures');
    } else {
      setIsFiguresHidden(true);
    }
  };

  const handleUnlockCustomer = (customerId) => {
    openPasswordModal(customerId);
  };

  const getNextPaymentDate = (customer) => {
    if (!customer.history || customer.history.length === 0) return 'Aucune transaction';
    const lastTx = customer.history[0];
    let txDate = new Date(lastTx.date);
    if (isNaN(txDate.getTime())) {
      txDate = new Date();
    }
    const dueDate = new Date(txDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    return dueDate.toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const compressImage = (file, maxWidth = 800, maxHeight = 800, quality = 0.75) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() }));
              } else {
                reject(new Error('Compression failed'));
              }
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const uploadProductImageToStorage = async (file) => {
    const fileToUpload = await compressImage(file, 800, 800, 0.75);
    const fileName = `${Date.now()}_${fileToUpload.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const { error: upErr } = await supabase.storage
      .from('product-images')
      .upload(fileName, fileToUpload, { upsert: false });
    if (!upErr) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
      if (data?.publicUrl) return data.publicUrl;
    }
    return DEFAULT_PRODUCT_IMAGE;
  };

  // JPG Invoice Selection & Staging Helpers
  const handleInvoiceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInvoiceFile(file);
    if (invoicePreviewUrl) URL.revokeObjectURL(invoicePreviewUrl);
    setInvoicePreviewUrl(URL.createObjectURL(file));

    // If user hasn't staged items yet, load the Z. Ikenna invoice lines as editable draft rows
    if (stagedBatchItems.length === 0) {
      loadSampleInvoiceIntoDraft();
    }
  };

  const loadSampleInvoiceIntoDraft = () => {
    const rows = SAMPLE_IKENNA_INVOICE_ITEMS.map((item, idx) => {
      const existingMatch = products.find(
        (p) => normalizeItemKey(p.name) === normalizeItemKey(item.name)
      );
      return {
        tempId: `${Date.now()}_${idx}`,
        name: existingMatch ? existingMatch.name : item.name,
        description: item.description,
        qty: item.qty,
        costPrice: item.costPrice,
        price: item.price,
        image_url: existingMatch?.image_url || DEFAULT_PRODUCT_IMAGE
      };
    });
    setStagedBatchItems(rows);
  };

  const handleParseInvoiceLines = () => {
    const lines = invoiceTextLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      alert('Collez au moins une ligne de facture (ex: Nom Article | Qté | Coût | Prix Vente | Description).');
      return;
    }

    const parsed = lines.map((line, idx) => {
      const parts = line.split('|').map((s) => s.trim());
      const itemName = parts[0] || `Article ${idx + 1}`;
      const qty = parseInt(parts[1], 10) || 1;
      const parsedCost = parseFloat((parts[2] || '').replace(/[^0-9.]/g, '')) || 0;
      const parsedSell =
        parseFloat((parts[3] || '').replace(/[^0-9.]/g, '')) || Math.round(parsedCost * 1.25);
      const desc = parts[4] || '';

      const existingMatch = products.find(
        (p) => normalizeItemKey(p.name) === normalizeItemKey(itemName)
      );

      return {
        tempId: `${Date.now()}_${idx}`,
        name: existingMatch ? existingMatch.name : itemName,
        description: desc,
        qty,
        costPrice: parsedCost,
        price: parsedSell,
        image_url: existingMatch?.image_url || DEFAULT_PRODUCT_IMAGE
      };
    });

    setStagedBatchItems((prev) => [...prev, ...parsed]);
    setInvoiceTextLines('');
  };

  const handleAddBlankStagedRow = () => {
    setStagedBatchItems((prev) => [
      ...prev,
      {
        tempId: `${Date.now()}_${prev.length}`,
        name: '',
        description: '',
        qty: 1,
        costPrice: 0,
        price: 0,
        image_url: DEFAULT_PRODUCT_IMAGE
      }
    ]);
  };

  const handleUpdateStagedRow = (tempId, field, value) => {
    setStagedBatchItems((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveStagedRow = (tempId) => {
    setStagedBatchItems((prev) => prev.filter((row) => row.tempId !== tempId));
  };

  // Publish staged invoice rows as a new batch (e.g., BATCH-B), keeping old batch rows separate
  // and optionally archiving previous batch rows
  const handlePublishNewBatchFromInvoice = async (e) => {
    e.preventDefault();
    const targetBatch = (invoiceBatchCode || 'BATCH-B').trim().toUpperCase();
    const validRows = stagedBatchItems.filter((r) => r.name && r.name.trim().length > 0);

    if (validRows.length === 0) {
      alert('Ajoutez ou vérifiez au moins un article dans la facture avant de publier le batch.');
      return;
    }

    setPublishingBatch(true);
    try {
      let uploadedInvoiceUrl = '';
      if (invoiceFile) {
        uploadedInvoiceUrl = await uploadProductImageToStorage(invoiceFile);
      }

      const newProductPayloads = validRows.map((row) => {
        const qtyVal = Math.max(0, parseInt(row.qty, 10) || 0);
        const costVal = Math.max(0, parseFloat(row.costPrice) || 0);
        const priceVal = Math.max(0, parseFloat(row.price) || 0);
        const noteText = [
          row.description?.trim(),
          uploadedInvoiceUrl ? `Invoice JPG: ${uploadedInvoiceUrl}` : ''
        ]
          .filter(Boolean)
          .join(' — ');

        return {
          name: row.name.trim(),
          description: noteText,
          price: priceVal,
          cost_price: costVal,
          image_url: row.image_url || DEFAULT_PRODUCT_IMAGE,
          quantity: qtyVal,
          initial_quantity: qtyVal,
          stock_status: qtyVal > 0,
          batch_reference: targetBatch,
          is_archived: false
        };
      });

      const { error: insertErr } = await supabase.from('products').insert(newProductPayloads);
      if (insertErr) throw insertErr;

      // Archive previous batch rows while keeping them in database for review/history
      if (oldBatchToArchive !== 'NONE') {
        if (oldBatchToArchive === 'ALL_ACTIVE') {
          const { error: archErr } = await supabase
            .from('products')
            .update({ is_archived: true })
            .eq('is_archived', false)
            .neq('batch_reference', targetBatch);
          if (archErr) throw archErr;
        } else {
          const { error: archErr } = await supabase
            .from('products')
            .update({ is_archived: true })
            .eq('batch_reference', oldBatchToArchive);
          if (archErr) throw archErr;
        }
      }

      setStagedBatchItems([]);
      setInvoiceFile(null);
      if (invoicePreviewUrl) {
        URL.revokeObjectURL(invoicePreviewUrl);
        setInvoicePreviewUrl('');
      }
      setSelectedBatchFilter(targetBatch);
      await fetchProducts();
      alert(`${newProductPayloads.length} article(s) publiés sous ${targetBatch} ! Les anciens lots restent conservés séparément.`);
    } catch (err) {
      alert(`Erreur lors de la création du batch: ${err.message}`);
    } finally {
      setPublishingBatch(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!name || !price || quantity === '' || !batch) return;
    setUploading(true);
    let image_url = editingProduct ? editingProduct.image_url : DEFAULT_PRODUCT_IMAGE;
    try {
      if (imageFile) {
        image_url = await uploadProductImageToStorage(imageFile);
      }
      const parsedQty = parseInt(quantity, 10) || 0;
      const parsedInitQty =
        initialQuantity !== ''
          ? parseInt(initialQuantity, 10)
          : editingProduct
          ? editingProduct.initial_quantity
          : parsedQty;

      const payload = {
        name: name.trim(),
        description: description.trim(),
        price: parseFloat(price),
        cost_price: parseFloat(costPrice) || 0,
        image_url,
        quantity: parsedQty,
        initial_quantity: parsedInitQty || parsedQty,
        stock_status: parsedQty > 0,
        batch_reference: batch.trim().toUpperCase(),
        is_archived: editingProduct ? Boolean(editingProduct.is_archived) : false
      };

      if (editingProduct) {
        const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
        if (error) throw error;
        alert('Produit mis à jour avec succès !');
      } else {
        const { error } = await supabase.from('products').insert([payload]);
        if (error) throw error;
        alert('Produit publié avec succès !');
      }

      setName('');
      setPrice('');
      setCostPrice('');
      setQuantity('');
      setInitialQuantity('');
      setDescription('');
      setBatch('BATCH-B');
      setImageFile(null);
      setEditingProduct(null);
      await fetchProducts();
    } catch (err) {
      alert(`Erreur: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleStartEditProduct = (p) => {
    setEditingProduct(p);
    setName(p.name);
    setPrice(p.price);
    setCostPrice(p.cost_price || '');
    setQuantity(p.quantity);
    setInitialQuantity(
      p.initial_quantity !== undefined && p.initial_quantity !== null ? p.initial_quantity : p.quantity
    );
    setDescription(p.description || '');
    setBatch(p.batch_reference || '');
  };

  const handleCancelEditProduct = () => {
    setEditingProduct(null);
    setName('');
    setPrice('');
    setCostPrice('');
    setQuantity('');
    setInitialQuantity('');
    setDescription('');
    setBatch('BATCH-B');
    setImageFile(null);
  };

  const handleUpdateStockVolume = async (id, newVolume) => {
    const parsedVolume = Math.max(0, parseInt(newVolume, 10) || 0);
    const { error } = await supabase
      .from('products')
      .update({ quantity: parsedVolume, stock_status: parsedVolume > 0 })
      .eq('id', id);
    if (!error) {
      setProducts((prev) =>
        prev.map((p) =>
          String(p.id) === String(id)
            ? { ...p, quantity: parsedVolume, stock_status: parsedVolume > 0 }
            : p
        )
      );
    }
  };

  const handleArchiveProduct = async (id, archiveState = true) => {
    const confirmMsg = archiveState
      ? 'Voulez-vous archiver ce produit ? Il restera consultable dans les archives et conservera ses données.'
      : 'Voulez-vous restaurer ce produit ?';
    if (!window.confirm(confirmMsg)) return;

    const { error } = await supabase.from('products').update({ is_archived: archiveState }).eq('id', id);
    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (String(p.id) === String(id) ? { ...p, is_archived: archiveState } : p))
      );
    } else {
      alert(`Erreur d'archivage: ${error.message}`);
    }
  };

  // Add item to cart using the current effective price (newest batch price)
  const handleAddToCart = () => {
    if (!cartProductId) return;
    const prod = products.find((p) => String(p.id) === String(cartProductId));
    if (!prod) return;
    const qty = Math.max(1, parseInt(cartQty, 10) || 1);

    if (qty > prod.quantity) {
      alert(`Quantité sélectionnée supérieure au stock disponible (${prod.quantity}).`);
      return;
    }

    const effectiveUnitPrice = getCurrentEffectivePrice(prod);
    const existingIndex = cartItems.findIndex(
      (item) => String(item.productId) === String(prod.id)
    );

    if (existingIndex > -1) {
      const updated = [...cartItems];
      const nextQty = updated[existingIndex].qty + qty;
      if (nextQty > prod.quantity) {
        alert(`Stock insuffisant pour ajouter ${qty} unité(s) supplémentaire(s).`);
        return;
      }
      updated[existingIndex].qty = nextQty;
      updated[existingIndex].price = effectiveUnitPrice;
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          productId: prod.id,
          name: prod.name,
          batch: prod.batch_reference || 'N/A',
          price: effectiveUnitPrice,
          qty
        }
      ]);
    }
    setCartProductId('');
    setCartQty('1');
  };

  const handleRemoveFromCart = (index) => setCartItems(cartItems.filter((_, i) => i !== index));

  const handleUpdateCartItemQty = (index, newQty) => {
    const qty = Math.max(0, parseInt(newQty, 10) || 0);
    const updated = [...cartItems];
    updated[index].qty = qty;
    setCartItems(updated);
  };

  const handleUpdateCartItemPrice = (index, newPrice) => {
    const nextPrice = Math.max(0, parseFloat(newPrice) || 0);
    const updated = [...cartItems];
    updated[index].price = nextPrice;
    setCartItems(updated);
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const paidAmount = parseFloat(ledgerForm.initialPaid) || 0;
  const remainingDebt = Math.max(0, cartTotal - paidAmount);

  const handleFinalizeSale = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      alert('Veuillez ajouter au moins un article au panier.');
      return;
    }
    if (!ledgerForm.customerId) {
      alert('Veuillez sélectionner un client.');
      return;
    }

    try {
      const balance = remainingDebt;
      const saleBatchLabel =
        cartItems.length === 1
          ? cartItems[0].batch
          : [...new Set(cartItems.map((i) => i.batch))].join(' + ');
      const goodsDescription = cartItems
        .map((item) => `${item.qty}x ${item.name} [${item.batch}] @ ${item.price.toLocaleString()}`)
        .join(', ');
      const currentDate = new Date().toISOString().split('T')[0];
      let targetCustomerId = ledgerForm.customerId;

      if (ledgerForm.customerId === 'new') {
        const { data: newCustData, error: custErr } = await supabase
          .from('customers')
          .insert([
            {
              name: ledgerForm.newName.trim(),
              phone: ledgerForm.newPhone.trim(),
              total_debt: balance
            }
          ])
          .select()
          .single();
        if (custErr) throw custErr;
        targetCustomerId = newCustData.id;
      } else {
        const existingCust = customers.find((c) => String(c.id) === String(ledgerForm.customerId));
        const currentDebt = existingCust ? parseFloat(existingCust.totalDebt) || 0 : 0;
        const { error: updateErr } = await supabase
          .from('customers')
          .update({ total_debt: currentDebt + balance })
          .eq('id', targetCustomerId);
        if (updateErr) throw updateErr;
      }

      const { error: histErr } = await supabase.from('customer_history').insert([
        {
          customer_id: targetCustomerId,
          date: currentDate,
          batch: saleBatchLabel,
          product_id: cartItems.length === 1 ? cartItems[0].productId : null,
          qty: cartItems.reduce((sum, item) => sum + item.qty, 0),
          goods: goodsDescription,
          total: cartTotal,
          paid: paidAmount,
          type: 'Sale',
          items: cartItems
        }
      ]);
      if (histErr) throw histErr;

      for (const item of cartItems) {
        if (item.productId) {
          const selectedProd = products.find((p) => String(p.id) === String(item.productId));
          if (selectedProd) {
            const newStock = Math.max(0, selectedProd.quantity - item.qty);
            await supabase
              .from('products')
              .update({ quantity: newStock, stock_status: newStock > 0 })
              .eq('id', selectedProd.id);
          }
        }
      }

      setLedgerForm({ customerId: '', newName: '', newPhone: '', initialPaid: '' });
      setCartItems([]);
      localStorage.removeItem('akuDonCart');
      await fetchProducts();
      await fetchCustomersFromSupabase();
      alert('Vente enregistrée avec succès dans le registre du batch !');
    } catch (err) {
      alert(`Erreur lors de l'enregistrement: ${err.message}`);
    }
  };

  const handleDeleteSale = async (customerId, historyRecord) => {
    if (!historyRecord.items || historyRecord.items.length === 0) {
      alert("Impossible d'annuler cette ancienne vente car les détails des articles sont manquants.");
      return;
    }

    if (
      !window.confirm(
        'Voulez-vous vraiment annuler cette vente ? Les articles retourneront en stock et la dette sera recalculée.'
      )
    ) {
      return;
    }

    try {
      for (const item of historyRecord.items) {
        if (item.productId) {
          const prod = products.find((p) => String(p.id) === String(item.productId));
          if (prod) {
            const newStock = prod.quantity + item.qty;
            await supabase
              .from('products')
              .update({ quantity: newStock, stock_status: newStock > 0 })
              .eq('id', prod.id);
          }
        }
      }

      const customer = customers.find((c) => String(c.id) === String(customerId));
      const originalDebtAdded =
        (parseFloat(historyRecord.total) || 0) - (parseFloat(historyRecord.paid) || 0);
      const newDebt = Math.max(0, (parseFloat(customer?.totalDebt) || 0) - originalDebtAdded);

      if (customer && customer.history.length === 1) {
        if (
          window.confirm(
            "C'est la seule transaction de ce client. Voulez-vous également supprimer ce client de la base de données ?"
          )
        ) {
          await supabase.from('customers').delete().eq('id', customerId);
        } else {
          await supabase.from('customers').update({ total_debt: newDebt }).eq('id', customerId);
        }
      } else {
        await supabase.from('customers').update({ total_debt: newDebt }).eq('id', customerId);
      }

      await supabase.from('customer_history').delete().eq('id', historyRecord.id);

      alert('Vente annulée avec succès. Le stock a été mis à jour.');
      fetchProducts();
      fetchCustomersFromSupabase();
    } catch (error) {
      alert(`Erreur lors de l'annulation: ${error.message}`);
    }
  };

  const handleSaveSaleEdit = async (e) => {
    e.preventDefault();
    try {
      let newTotal = 0;
      let newTotalQty = 0;
      const updatedItems = [];

      for (const editedItem of editingSale.items) {
        const originalItem = editingSale.originalItems.find(
          (i) => String(i.productId) === String(editedItem.productId)
        );
        const originalQty = originalItem ? originalItem.qty : 0;
        const qtyDiff = originalQty - editedItem.qty;

        if (qtyDiff !== 0) {
          const prod = products.find((p) => String(p.id) === String(editedItem.productId));
          if (prod) {
            const newStock = prod.quantity + qtyDiff;
            if (newStock < 0) throw new Error(`Stock insuffisant pour ${prod.name}`);
            await supabase
              .from('products')
              .update({ quantity: newStock, stock_status: newStock > 0 })
              .eq('id', prod.id);
          }
        }

        newTotal += editedItem.price * editedItem.qty;
        newTotalQty += editedItem.qty;

        if (editedItem.qty > 0) {
          updatedItems.push(editedItem);
        }
      }

      const originalDebtAdded = editingSale.total - editingSale.paid;
      const newDebtAdded = newTotal - editingSale.paid;
      const debtDifference = originalDebtAdded - newDebtAdded;

      const customer = customers.find((c) => String(c.id) === String(editingSale.customerId));
      const newCustomerDebt = Math.max(0, customer.totalDebt - debtDifference);

      await supabase.from('customers').update({ total_debt: newCustomerDebt }).eq('id', customer.id);

      const goodsDescription = updatedItems
        .map((item) => `${item.qty}x ${item.name} [${item.batch}]`)
        .join(', ');

      await supabase
        .from('customer_history')
        .update({
          items: updatedItems,
          total: newTotal,
          qty: newTotalQty,
          goods: goodsDescription || 'Aucun article (Remboursé)'
        })
        .eq('id', editingSale.id);

      alert('Vente modifiée avec succès. Le stock et les dettes ont été mis à jour.');
      setEditingSale(null);
      fetchProducts();
      fetchCustomersFromSupabase();
    } catch (err) {
      alert(`Erreur de modification: ${err.message}`);
    }
  };

  const handleRecordPayment = async (e, customerId, currentDebt) => {
    e.preventDefault();
    const payAmt = parseFloat(paymentForm.amount) || 0;
    if (payAmt <= 0) return;
    try {
      const newDebt = Math.max(0, currentDebt - payAmt);
      const { error: updateErr } = await supabase
        .from('customers')
        .update({ total_debt: newDebt })
        .eq('id', customerId);
      if (updateErr) throw updateErr;

      const activeBatchLabel =
        ledgerBatchFilter !== 'ALL' ? ledgerBatchFilter : 'CURRENT-BATCH';

      const { error: histErr } = await supabase.from('customer_history').insert([
        {
          customer_id: customerId,
          date: new Date().toISOString().split('T')[0],
          batch: activeBatchLabel,
          type: 'Payment',
          paid: payAmt,
          goods: 'Debt Reconciliation',
          total: 0,
          qty: 0,
          items: []
        }
      ]);
      if (histErr) throw histErr;

      setPaymentForm({ amount: '', customerId: null });
      await fetchCustomersFromSupabase();
      alert('Paiement enregistré !');
    } catch (err) {
      alert(`Erreur de paiement: ${err.message}`);
    }
  };

  const handleDeletePayment = async (customerId, paymentRecord) => {
    const refundedAmount = parseFloat(paymentRecord.paid) || 0;
    if (
      !window.confirm(
        `Supprimer ce paiement de ${refundedAmount.toLocaleString()} ? Le montant sera remis sur la dette de ce client.`
      )
    ) {
      return;
    }

    try {
      const customer = customers.find((c) => String(c.id) === String(customerId));
      const restoredDebt = (parseFloat(customer?.totalDebt) || 0) + refundedAmount;

      const { error: custErr } = await supabase
        .from('customers')
        .update({ total_debt: restoredDebt })
        .eq('id', customerId);
      if (custErr) throw custErr;

      const { error: histErr } = await supabase
        .from('customer_history')
        .delete()
        .eq('id', paymentRecord.id);
      if (histErr) throw histErr;

      await fetchCustomersFromSupabase();
      alert('Paiement supprimé et montant retourné sur la dette du client.');
    } catch (err) {
      alert(`Erreur lors de la suppression du paiement: ${err.message}`);
    }
  };

  const handleSavePaymentEdit = async (e) => {
    e.preventDefault();
    if (!editingPayment) return;

    const newPaidAmount = parseFloat(editingPayment.paid);
    if (isNaN(newPaidAmount) || newPaidAmount < 0) {
      alert('Veuillez saisir un montant valide.');
      return;
    }

    try {
      const oldPaidAmount = parseFloat(editingPayment.originalPaid) || 0;
      const paidDelta = newPaidAmount - oldPaidAmount;

      const customer = customers.find((c) => String(c.id) === String(editingPayment.customerId));
      const updatedDebt = Math.max(0, (parseFloat(customer?.totalDebt) || 0) - paidDelta);

      const { error: custErr } = await supabase
        .from('customers')
        .update({ total_debt: updatedDebt })
        .eq('id', editingPayment.customerId);
      if (custErr) throw custErr;

      const { error: histErr } = await supabase
        .from('customer_history')
        .update({
          paid: newPaidAmount,
          date: editingPayment.date || new Date().toISOString().split('T')[0]
        })
        .eq('id', editingPayment.id);
      if (histErr) throw histErr;

      setEditingPayment(null);
      await fetchCustomersFromSupabase();
      alert('Paiement modifié et dette mise à jour.');
    } catch (err) {
      alert(`Erreur lors de la modification du paiement: ${err.message}`);
    }
  };

  const handleSaveCustomerEdit = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          name: editingCustomer.name.trim(),
          phone: editingCustomer.phone.trim()
        })
        .eq('id', editingCustomer.id);
      if (error) throw error;
      setEditingCustomer(null);
      await fetchCustomersFromSupabase();
      alert('Informations client mises à jour !');
    } catch (err) {
      alert(`Erreur mise à jour client: ${err.message}`);
    }
  };

  const getProductSoldQty = (productId) => {
    return customers.reduce((acc, c) => {
      return (
        acc +
        (c.history || []).reduce((hAcc, h) => {
          if (h.items && Array.isArray(h.items)) {
            const item = h.items.find((i) => String(i.productId) === String(productId));
            return hAcc + (item ? parseInt(item.qty, 10) || 0 : 0);
          } else if (String(h.productId) === String(productId)) {
            return hAcc + (parseInt(h.qty, 10) || 1);
          }
          return hAcc;
        }, 0)
      );
    }, 0);
  };

  const getTrueInitialQty = (p) => {
    if (p.initial_quantity !== undefined && p.initial_quantity !== null && p.initial_quantity !== '') {
      return parseInt(p.initial_quantity, 10);
    }
    return (parseInt(p.quantity, 10) || 0) + getProductSoldQty(p.id);
  };

  const totalInventoryCost = products.reduce(
    (acc, p) => acc + (parseFloat(p.cost_price) || 0) * getTrueInitialQty(p),
    0
  );
  const totalExpectedRevenue = products.reduce(
    (acc, p) => acc + getCurrentEffectivePrice(p) * getTrueInitialQty(p),
    0
  );
  // Current stock value uses newest batch price even for remaining older-batch stock
  const totalPotentialRetail = products
    .filter((p) => !p.is_archived || (parseInt(p.quantity, 10) || 0) > 0)
    .reduce((acc, p) => acc + getCurrentEffectivePrice(p) * (parseInt(p.quantity, 10) || 0), 0);
  const totalGoodsSoldCost = products.reduce(
    (acc, p) => acc + (parseFloat(p.cost_price) || 0) * getProductSoldQty(p.id),
    0
  );
  const totalSalesRevenue = customers.reduce(
    (acc, c) => acc + (c.history || []).reduce((hAcc, h) => hAcc + (parseFloat(h.total) || 0), 0),
    0
  );
  const totalOutstandingDebt = customers.reduce((acc, c) => acc + (parseFloat(c.totalDebt) || 0), 0);

  const uniqueBatches = ['ALL', ...new Set(products.map((p) => p.batch_reference).filter(Boolean))];
  const filteredProducts = products.filter((p) => {
    const matchesBatch = selectedBatchFilter === 'ALL' || p.batch_reference === selectedBatchFilter;
    const matchesArchiveState = showArchived ? p.is_archived : !p.is_archived;
    return matchesBatch && matchesArchiveState;
  });

  // Storefront displays non-archived products AND remaining old-batch items with stock >= 1,
  // priced at the newest batch's selling price
  const frontPageProducts = products.filter((p) => {
    const qty = parseInt(p.quantity, 10);
    return !isNaN(qty) && qty >= 1 && (!p.is_archived || qty >= 1);
  });

  const debtorsList = customers.filter((c) => c.totalDebt > 0);

  const ledgerBatches = React.useMemo(() => {
    const set = new Set(['ALL']);
    customers.forEach((c) => {
      (c.history || []).forEach((h) => {
        if (h.batch) set.add(h.batch);
      });
    });
    products.forEach((p) => {
      if (p.batch_reference) set.add(p.batch_reference);
    });
    return Array.from(set);
  }, [customers, products]);

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="text-center mb-5">
            <h2 className="text-lg font-bold text-gray-900">Connexion Admin</h2>
            <p className="text-xs text-gray-500 mt-1">AkuDon Cosmetics Ventures - Admin Portal</p>
            {authError && (
              <p className="text-red-500 text-xs mt-2 font-medium bg-red-50 p-2 rounded-lg">
                {authError}
              </p>
            )}
          </div>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                Adresse Email
              </label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full border p-2.5 rounded-xl text-xs"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                Mot de passe
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full border p-2.5 rounded-xl text-xs"
                required
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold py-2.5 rounded-xl uppercase tracking-wider"
            >
              {authLoading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-gray-900 font-sans p-3 sm:p-6 lg:p-8 relative">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER & SECURITY TOGGLE */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center space-x-2 ${
                activeTab === 'inventory' ? 'bg-[#f68b1e] text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              <Package className="w-4 h-4" /> <span>Inventory & Batches</span>
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center space-x-2 ${
                activeTab === 'customers' ? 'bg-[#f68b1e] text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              <Users className="w-4 h-4" /> <span>Customer Ledger & Cart</span>
            </button>
            <button
              onClick={() => setActiveTab('storefront')}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs sm:text-sm font-bold rounded-lg flex items-center justify-center space-x-2 ${
                activeTab === 'storefront' ? 'bg-[#f68b1e] text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              <Eye className="w-4 h-4" /> <span>Front-Page Preview</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={toggleHideFigures}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-colors ${
                !isFiguresHidden ? 'bg-amber-100 text-amber-800' : 'bg-zinc-100 text-zinc-700'
              }`}
            >
              {isFiguresHidden ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{isFiguresHidden ? 'Afficher les Chiffres' : 'Masquer Chiffres'}</span>
            </button>
            <button
              onClick={handleAdminLogout}
              className="px-3 py-1.5 text-xs font-bold bg-red-50 text-red-600 rounded-lg hover:bg-red-100 flex items-center justify-center space-x-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> <span>Déconnexion</span>
            </button>
          </div>
        </div>

        {/* FINANCIAL METRICS */}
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

        {/* TAB 1: INVENTORY & JPG INVOICE NEW BATCH CREATOR */}
        {activeTab === 'inventory' && (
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
                    onClick={loadSampleInvoiceIntoDraft}
                    className="px-3 py-1.5 text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200 rounded-lg hover:bg-orange-100"
                  >
                    Charger Lignes Facture JPG
                  </button>
                  <button
                    type="button"
                    onClick={handleAddBlankStagedRow}
                    className="px-3 py-1.5 text-xs font-bold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> <span>Ajouter Ligne</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handlePublishNewBatchFromInvoice} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                      1. Fichier Facture (JPG)
                    </label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,image/jpeg"
                      onChange={handleInvoiceFileChange}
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

                {/* Optional quick paste parser */}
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
                      onClick={handleParseInvoiceLines}
                      className="px-4 py-2 bg-[#f68b1e] text-white text-xs font-bold rounded-lg uppercase"
                    >
                      Ajouter Ligne
                    </button>
                  </div>
                </div>

                {/* Editable Staged Rows Before Publishing */}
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
                                onChange={(e) => handleUpdateStagedRow(row.tempId, 'name', e.target.value)}
                                className="w-full border p-1.5 rounded font-bold text-xs"
                                required
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.description}
                                onChange={(e) =>
                                  handleUpdateStagedRow(row.tempId, 'description', e.target.value)
                                }
                                placeholder="Note / texte article"
                                className="w-full border p-1.5 rounded text-xs"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="number"
                                min="0"
                                value={row.qty}
                                onChange={(e) =>
                                  handleUpdateStagedRow(row.tempId, 'qty', parseInt(e.target.value, 10) || 0)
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
                                  handleUpdateStagedRow(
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
                                  handleUpdateStagedRow(
                                    row.tempId,
                                    'price',
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-28 border p-1.5 rounded text-right font-black text-orange-600 text-xs"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveStagedRow(row.tempId)}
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
                      onClick={handleCancelEditProduct}
                      className="text-gray-400 hover:text-red-500 text-xs flex items-center"
                    >
                      <X className="w-3.5 h-3.5 mr-1" /> Annuler
                    </button>
                  )}
                </div>
                <form onSubmit={handleSaveProduct} className="space-y-3.5">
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
                        const effectivePrice = getCurrentEffectivePrice(p);
                        return (
                          <tr
                            key={p.id}
                            className={`hover:bg-gray-50/50 ${
                              p.is_archived ? 'opacity-75 bg-gray-50' : ''
                            }`}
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
                            <td className="p-2.5 text-gray-500">
                              {p.cost_price?.toLocaleString()}
                            </td>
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
                                value={p.quantity !== null ? p.quantity : 0}
                                onChange={(e) => handleUpdateStockVolume(p.id, e.target.value)}
                                className="w-16 border text-center p-1 rounded font-bold"
                              />
                            </td>
                            <td className="p-2.5 text-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditProduct(p)}
                                className="text-blue-500 hover:text-blue-700"
                              >
                                <Pencil className="w-4 h-4 inline" />
                              </button>
                              {p.is_archived ? (
                                <button
                                  type="button"
                                  onClick={() => handleArchiveProduct(p.id, false)}
                                  className="text-green-600 hover:text-green-800"
                                >
                                  <RotateCcw className="w-4 h-4 inline" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleArchiveProduct(p.id, true)}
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
        )}

        {/* TAB 2: LEDGER AND CART (BATCH-AWARE) */}
        {activeTab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-fit space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700 pb-2 border-b">
                Enregistrer une Vente (Prix Batch Actuel)
              </h3>
              <form onSubmit={handleFinalizeSale} className="space-y-4">
                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1">
                    Sélectionner le Client (Existant ou Nouveau)
                  </label>
                  <select
                    value={ledgerForm.customerId}
                    onChange={(e) => setLedgerForm({ ...ledgerForm, customerId: e.target.value })}
                    className="w-full border p-2.5 text-xs rounded-lg"
                    required
                  >
                    <option value="">-- Choisir un Client --</option>
                    <option value="new">+ Enregistrer un Nouveau Client</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || 'N/A'})
                      </option>
                    ))}
                  </select>
                </div>
                {ledgerForm.customerId === 'new' && (
                  <div className="space-y-3 p-3 bg-gray-50 rounded-lg border">
                    <input
                      type="text"
                      placeholder="Nom du Client"
                      value={ledgerForm.newName}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, newName: e.target.value })}
                      className="w-full border p-2 text-xs rounded-lg bg-white"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Numéro de Téléphone"
                      value={ledgerForm.newPhone}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, newPhone: e.target.value })}
                      className="w-full border p-2 text-xs rounded-lg bg-white"
                      required
                    />
                  </div>
                )}

                <div className="bg-gray-50 p-3.5 rounded-xl border space-y-3">
                  <label className="text-[10px] text-gray-500 font-bold uppercase block">
                    Ajouter des articles (Nouveau Batch ou Reste Ancien Batch au Prix Actuel)
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    <select
                      value={cartProductId}
                      onChange={(e) => setCartProductId(e.target.value)}
                      className="w-full border p-2 text-xs rounded-lg bg-white"
                    >
                      <option value="">-- Choisir un produit en stock --</option>
                      {products
                        .filter((p) => (parseInt(p.quantity, 10) || 0) > 0)
                        .map((p) => {
                          const activePrice = getCurrentEffectivePrice(p);
                          return (
                            <option key={p.id} value={p.id}>
                              [{p.batch_reference}] {p.name} - {activePrice.toLocaleString()} (Stock:{' '}
                              {p.quantity})
                            </option>
                          );
                        })}
                    </select>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qté"
                        value={cartQty}
                        onChange={(e) => setCartQty(e.target.value)}
                        className="w-20 border p-2 text-xs rounded-lg bg-white text-center font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="flex-1 bg-orange-600 text-white text-xs font-bold py-2 px-3 rounded-lg uppercase"
                      >
                        + Ajouter
                      </button>
                    </div>
                  </div>

                  {cartItems.length > 0 && (
                    <div className="mt-3 bg-white rounded-lg border overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-100 text-gray-500 font-bold border-b">
                          <tr>
                            <th className="p-2">Article (Batch)</th>
                            <th className="p-2 text-center">Qté</th>
                            <th className="p-2 text-right">Prix U.</th>
                            <th className="p-2 text-center">Act</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {cartItems.map((item, index) => (
                            <tr key={index}>
                              <td className="p-2 font-bold">
                                <div>{item.name}</div>
                                <span className="text-[10px] text-orange-600">{item.batch}</span>
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.qty}
                                  onChange={(e) =>
                                    handleUpdateCartItemQty(index, e.target.value)
                                  }
                                  className="w-12 border text-center p-1 rounded font-bold text-xs"
                                />
                              </td>
                              <td className="p-2 text-right">
                                <input
                                  type="number"
                                  value={item.price}
                                  onChange={(e) =>
                                    handleUpdateCartItemPrice(index, e.target.value)
                                  }
                                  className="w-20 border text-right p-1 rounded font-bold text-xs"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFromCart(index)}
                                  className="text-red-500"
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
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1">
                    Montant Payé Initial
                  </label>
                  <input
                    type="number"
                    placeholder="Montant payé"
                    value={ledgerForm.initialPaid}
                    onChange={(e) => setLedgerForm({ ...ledgerForm, initialPaid: e.target.value })}
                    className="w-full border p-2.5 text-xs rounded-lg"
                    required
                  />
                </div>

                {cartItems.length > 0 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Panier:</span>
                      <span className="font-bold">{cartTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Montant Payé:</span>
                      <span className="font-bold text-green-600">
                        {paidAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-orange-200 pt-1 text-orange-900 font-extrabold">
                      <span>Ajouté à la Dette:</span>
                      <span>{remainingDebt.toLocaleString()}</span>
                    </div>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={cartItems.length === 0}
                  className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white text-xs py-3 rounded-lg font-bold uppercase tracking-wider"
                >
                  Terminer & Enregistrer
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {/* DEBTORS & REMINDER BOX */}
              <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-amber-200">
                  <h4 className="font-black text-xs uppercase tracking-wide text-amber-900 flex items-center">
                    <Bell className="w-4 h-4 mr-1.5 text-amber-600 animate-bounce" /> Suivi des
                    Débiteurs & Rappels de Paiement (+7 Jours)
                  </h4>
                  <span className="bg-amber-200 text-amber-900 font-bold px-2.5 py-0.5 rounded-full text-xs">
                    {debtorsList.length} débiteur(s)
                  </span>
                </div>
                {debtorsList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {debtorsList.map((debtor) => (
                      <div
                        key={debtor.id}
                        className="bg-white p-3 rounded-lg border border-amber-200 shadow-xs flex flex-col justify-between space-y-2"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-extrabold text-sm text-gray-900">{debtor.name}</p>
                            <p className="text-[11px] text-gray-500 flex items-center">
                              <Phone className="w-3 h-3 mr-1" /> {debtor.phone || 'N/A'}
                            </p>
                          </div>
                          <span className="text-xs font-black text-red-600 bg-red-50 px-2 py-0.5 rounded">
                            {debtor.totalDebt.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
                          <span className="text-gray-500 flex items-center font-semibold">
                            <Calendar className="w-3 h-3 mr-1 text-amber-600" /> Prochain Paiement:
                          </span>
                          <span className="font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                            {getNextPaymentDate(debtor)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700 italic">
                    Aucun client n'a de dette en cours. Tout est réglé !
                  </p>
                )}
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
                  <h3 className="font-bold text-xs uppercase tracking-wide text-gray-700 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-orange-600" />
                    <span>Registre Clients par Batch & Historique</span>
                  </h3>
                  <select
                    value={ledgerBatchFilter}
                    onChange={(e) => setLedgerBatchFilter(e.target.value)}
                    className="border p-1.5 text-xs rounded-lg bg-gray-50 font-bold"
                  >
                    {ledgerBatches.map((b) => (
                      <option key={b} value={b}>
                        {b === 'ALL' ? 'Tous les Batches' : `Batch: ${b}`}
                      </option>
                    ))}
                  </select>
                </div>

                {editingCustomer && (
                  <form
                    onSubmit={handleSaveCustomerEdit}
                    className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-xs text-blue-900 uppercase">Modifier Client</h4>
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(null)}
                        className="text-gray-400 hover:text-red-500 text-xs"
                      >
                        Annuler
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={editingCustomer.name}
                        onChange={(e) =>
                          setEditingCustomer({ ...editingCustomer, name: e.target.value })
                        }
                        className="border p-2 text-xs rounded bg-white"
                        required
                        placeholder="Nom"
                      />
                      <input
                        type="text"
                        value={editingCustomer.phone}
                        onChange={(e) =>
                          setEditingCustomer({ ...editingCustomer, phone: e.target.value })
                        }
                        className="border p-2 text-xs rounded bg-white"
                        required
                        placeholder="Téléphone"
                      />
                    </div>
                    <button
                      type="submit"
                      className="bg-blue-600 text-white text-xs px-4 py-1.5 rounded font-bold"
                    >
                      Mettre à jour
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customers.map((c) => {
                    const isUnlocked = unlockedCustomers[c.id];
                    const visibleHistory =
                      ledgerBatchFilter === 'ALL'
                        ? c.history
                        : (c.history || []).filter(
                            (h) => String(h.batch || '').toUpperCase() === ledgerBatchFilter.toUpperCase()
                          );

                    return (
                      <div
                        key={c.id}
                        className="border rounded-xl p-4 bg-gray-50 flex flex-col justify-between space-y-3 relative"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-black text-sm text-gray-900">{c.name}</h4>
                              <p className="text-[11px] text-gray-500 flex items-center mt-0.5">
                                <Phone className="w-3 h-3 mr-1" /> {c.phone || 'Pas de téléphone'}
                              </p>
                            </div>

                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => setEditingCustomer(c)}
                                className="text-gray-400 hover:text-blue-600"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                  c.totalDebt > 0
                                    ? 'bg-red-100 text-red-600'
                                    : 'bg-green-100 text-green-600'
                                }`}
                              >
                                Dette: {isUnlocked ? `${c.totalDebt.toLocaleString()}` : '••••••••'}
                              </span>
                            </div>
                          </div>

                          {!isUnlocked ? (
                            <div className="my-3 p-4 bg-zinc-900/5 border border-dashed border-zinc-300 rounded-lg text-center space-y-2">
                              <p className="text-xs text-zinc-600 font-medium">
                                Les détails et l'historique de ce client sont masqués par
                                sécurité.
                              </p>
                              <button
                                type="button"
                                onClick={() => handleUnlockCustomer(c.id)}
                                className="inline-flex items-center space-x-1.5 bg-zinc-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                              >
                                <Lock className="w-3.5 h-3.5 text-amber-400" />
                                <span>Voir les détails (Mot de passe admin requis)</span>
                              </button>
                            </div>
                          ) : (
                            <>
                              {c.totalDebt > 0 && (
                                <form
                                  onSubmit={(e) => handleRecordPayment(e, c.id, c.totalDebt)}
                                  className="mt-3 flex space-x-2"
                                >
                                  <input
                                    type="number"
                                    placeholder="Montant du paiement"
                                    value={paymentForm.customerId === c.id ? paymentForm.amount : ''}
                                    onChange={(e) =>
                                      setPaymentForm({ amount: e.target.value, customerId: c.id })
                                    }
                                    className="w-full border p-1.5 text-xs rounded bg-white"
                                    required
                                  />
                                  <button
                                    type="submit"
                                    className="bg-green-600 text-white text-[10px] px-3 rounded font-bold whitespace-nowrap"
                                  >
                                    Régler Dette
                                  </button>
                                </form>
                              )}

                              <div className="pt-2 border-t mt-3">
                                <div className="flex justify-between items-center mb-1">
                                  <p className="text-[10px] font-bold text-gray-400">
                                    HISTORIQUE ({ledgerBatchFilter}):
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setUnlockedCustomers((prev) => ({ ...prev, [c.id]: false }))
                                    }
                                    className="text-[10px] text-blue-600 hover:underline"
                                  >
                                    Verrouiller à nouveau
                                  </button>
                                </div>
                                <ul className="text-[10px] space-y-1.5 text-gray-600 max-h-44 overflow-y-auto pr-1">
                                  {visibleHistory.map((h, i) => (
                                    <li
                                      key={h.id || i}
                                      className="bg-white p-2.5 rounded border border-gray-100 flex flex-col space-y-1.5 shadow-sm"
                                    >
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <span className="font-bold text-gray-700">{h.date}</span>
                                          <p className="text-gray-600 mt-0.5">
                                            {h.goods}{' '}
                                            <span className="text-orange-600 font-bold">
                                              ({h.batch || h.type})
                                            </span>
                                          </p>
                                        </div>
                                        <div className="text-right whitespace-nowrap ml-2">
                                          {h.type !== 'Payment' && (
                                            <div>
                                              Total:{' '}
                                              <span className="font-bold">
                                                {h.total?.toLocaleString()}
                                              </span>
                                            </div>
                                          )}
                                          <div>
                                            Payé:{' '}
                                            <span className="text-green-600 font-bold">
                                              {h.paid?.toLocaleString()}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      {h.type === 'Sale' && h.items && h.items.length > 0 && (
                                        <div className="flex space-x-3 pt-1.5 border-t border-gray-50 mt-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingSale({
                                                ...h,
                                                customerId: c.id,
                                                originalItems: JSON.parse(JSON.stringify(h.items))
                                              })
                                            }
                                            className="text-blue-500 hover:text-blue-700 font-bold flex items-center"
                                          >
                                            <Pencil className="w-3 h-3 mr-1" /> Modifier
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteSale(c.id, h)}
                                            className="text-red-500 hover:text-red-700 font-bold flex items-center"
                                          >
                                            <Trash2 className="w-3 h-3 mr-1" /> Annuler Vente
                                          </button>
                                        </div>
                                      )}

                                      {h.type === 'Payment' && (
                                        <div className="flex space-x-3 pt-1.5 border-t border-gray-50 mt-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingPayment({
                                                id: h.id,
                                                customerId: c.id,
                                                date: h.date || new Date().toISOString().split('T')[0],
                                                paid: h.paid || 0,
                                                originalPaid: h.paid || 0
                                              })
                                            }
                                            className="text-blue-500 hover:text-blue-700 font-bold flex items-center"
                                          >
                                            <Pencil className="w-3 h-3 mr-1" /> Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeletePayment(c.id, h)}
                                            className="text-red-500 hover:text-red-700 font-bold flex items-center"
                                          >
                                            <Trash2 className="w-3 h-3 mr-1" /> Delete
                                          </button>
                                        </div>
                                      )}
                                    </li>
                                  ))}
                                  {visibleHistory.length === 0 && (
                                    <li className="text-gray-400 italic py-2 text-center">
                                      Aucune transaction pour ce filtre de batch.
                                    </li>
                                  )}
                                </ul>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {customers.length === 0 && (
                    <div className="col-span-full text-center py-12 text-gray-400 text-xs bg-gray-50 rounded-xl border border-dashed border-gray-200">
                      Aucun client enregistré.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STOREFRONT PREVIEW (NEW BATCH PRICE APPLIED TO ALL AVAILABLE STOCK) */}
        {activeTab === 'storefront' && (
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
                const currentDisplayPrice = getCurrentEffectivePrice(p);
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
        )}
      </div>

      {/* SECURE PASSWORD MODAL */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-sm space-y-4 shadow-2xl border border-gray-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-sm text-gray-900 uppercase flex items-center">
                <Lock className="w-4 h-4 mr-1.5 text-amber-500" /> Mot de passe requis
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPasswordVerification} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Entrez votre mot de passe Admin :
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={modalPasswordInput}
                  onChange={(e) => setModalPasswordInput(e.target.value)}
                  className="w-full border p-3 rounded-xl text-sm font-bold tracking-widest bg-gray-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  autoFocus
                  required
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Les caractères sont masqués par sécurité.
                </p>
              </div>

              <div className="flex space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl uppercase tracking-wider"
                >
                  Déverrouiller
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDITING PAYMENT MODAL POPUP */}
      {editingPayment && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-md space-y-4 shadow-xl border border-gray-200">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-base text-gray-900">Modifier le Paiement</h3>
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentEdit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Montant Payé
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editingPayment.paid}
                  onChange={(e) => setEditingPayment({ ...editingPayment, paid: e.target.value })}
                  className="w-full border p-2.5 text-sm rounded-lg font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  Date du Paiement
                </label>
                <input
                  type="date"
                  value={editingPayment.date}
                  onChange={(e) => setEditingPayment({ ...editingPayment, date: e.target.value })}
                  className="w-full border p-2.5 text-xs rounded-lg"
                  required
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-xs text-blue-900 font-medium">
                La dette du client sera automatiquement ajustée selon la différence entre l'ancien
                et le nouveau montant.
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg uppercase"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg uppercase tracking-wide"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDITING SALE MODAL POPUP */}
      {editingSale && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg space-y-4 shadow-xl">
            <h3 className="font-black text-lg text-gray-900 border-b pb-2">
              Modifier les Quantités Achetées
            </h3>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {editingSale.items.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border"
                >
                  <div>
                    <p className="font-bold text-sm">{item.name}</p>
                    <p className="text-[10px] text-gray-500">
                      Prix unitaire: {item.price} | Batch: {item.batch}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <label className="text-xs font-bold text-gray-600">Qté:</label>
                    <input
                      type="number"
                      min="0"
                      value={item.qty}
                      onChange={(e) => {
                        const newItems = [...editingSale.items];
                        newItems[index].qty = parseInt(e.target.value, 10) || 0;
                        setEditingSale({ ...editingSale, items: newItems });
                      }}
                      className="w-16 border p-1.5 text-center text-sm rounded-lg font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
              <p className="text-xs text-orange-800 font-bold leading-relaxed">
                * Si vous réduisez la quantité, les articles seront automatiquement remis en stock. Si
                vous fixez la quantité à 0, l'article sera retiré. Les dettes de ce client
                seront recalculées.
              </p>
            </div>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingSale(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg uppercase"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveSaleEdit}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg uppercase tracking-wide"
              >
                Enregistrer & Ajuster
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}