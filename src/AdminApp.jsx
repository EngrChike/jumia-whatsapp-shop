import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from './utils/supabaseClient';
import { LogOut, Users, Package, Eye, Lock, Unlock, BarChart3 } from 'lucide-react';
import {
  SAMPLE_IKENNA_INVOICE_ITEMS,
  DEFAULT_PRODUCT_IMAGE,
  normalizeItemKey,
  buildPriceMapByItemName,
  getEffectiveBatchPrice,
  uploadProductImageToStorage
} from './utils/batchPricing';
import AdminAuthScreen from './components/AdminAuthScreen';
import FinancialMetricsBar from './components/FinancialMetricsBar';
import InventoryBatchTab from './components/InventoryBatchTab';
import CustomerLedgerTab from './components/CustomerLedgerTab';
import StorefrontPreviewTab from './components/StorefrontPreviewTab';
import ProductBatchAnalysisTab from './components/ProductBatchAnalysisTab';
import AdminModals from './components/AdminModals';

const TAB_STORAGE_KEY = 'akuDonActiveTab';
const CART_STORAGE_KEY = 'akuDonCart';

// Helper to cleanly parse and avoid floating-point errors (supports 0.5, 1, 1.5, etc.)
const parseQty = (val) => {
  const num = parseFloat(val);
  return isNaN(num) ? 0 : Math.round(num * 100) / 100;
};

export default function AdminApp() {
  const [session, setSession] = useState(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Stay on the exact same tab after page refresh
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem(TAB_STORAGE_KEY);
      return ['inventory', 'customers', 'storefront', 'analysis'].includes(saved)
        ? saved
        : 'inventory';
    } catch {
      return 'inventory';
    }
  });

  const [products, setProducts] = useState([]);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [isFiguresHidden, setIsFiguresHidden] = useState(true);
  const [unlockedCustomers, setUnlockedCustomers] = useState({});

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [modalPasswordInput, setModalPasswordInput] = useState('');
  const [unlockTarget, setUnlockTarget] = useState(null);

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

  const [invoiceFile, setInvoiceFile] = useState(null);
  const [invoicePreviewUrl, setInvoicePreviewUrl] = useState('');
  const [invoiceBatchCode, setInvoiceBatchCode] = useState('BATCH-B');
  const [oldBatchToArchive, setOldBatchToArchive] = useState('ALL_ACTIVE');
  const [invoiceTextLines, setInvoiceTextLines] = useState('');
  const [stagedBatchItems, setStagedBatchItems] = useState([]);
  const [publishingBatch, setPublishingBatch] = useState(false);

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

  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });
  const [cartProductId, setCartProductId] = useState('');
  const [cartQty, setCartQty] = useState('1');

  const [paymentForm, setPaymentForm] = useState({ amount: '', customerId: null });

  useEffect(() => {
    try {
      localStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // ignore storage quota errors
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems]);

  const fetchProducts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) setProducts(data);
    } catch (err) {
      console.error('Erreur produits:', err);
    }
  }, []);

  const fetchCustomersFromSupabase = useCallback(async () => {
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
          totalDebt: parseFloat(c.total_debt) || 0,
          history: c.customer_history ? [...c.customer_history].sort((a, b) => b.id - a.id) : []
        }));
        setCustomers(formatted);
      }
    } catch (err) {
      console.error('Erreur chargement clients Supabase:', err.message);
    }
  }, []);

  const refreshAllLiveData = useCallback(async () => {
    await Promise.all([fetchProducts(), fetchCustomersFromSupabase()]);
  }, [fetchProducts, fetchCustomersFromSupabase]);

  // Keep session across refreshes and avoid logging out on transient auth events
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!active) return;
      setSession(currentSession);
      setAuthInitialized(true);
      if (currentSession) {
        refreshAllLiveData();
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        setSession(null);
      } else if (nextSession) {
        setSession(nextSession);
      }
      setAuthInitialized(true);
      if (nextSession && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        refreshAllLiveData();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshAllLiveData]);

  // Realtime listener so calculations, sales & stock stay in sync immediately
  useEffect(() => {
    if (!session) return;

    const channel = supabase
      .channel('admin-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        fetchProducts();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, () => {
        fetchCustomersFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_history' }, () => {
        fetchCustomersFromSupabase();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, fetchProducts, fetchCustomersFromSupabase]);

  useEffect(() => {
    return () => {
      if (invoicePreviewUrl) URL.revokeObjectURL(invoicePreviewUrl);
    };
  }, [invoicePreviewUrl]);

  const priceMap = useMemo(() => buildPriceMapByItemName(products), [products]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: adminEmail,
        password: adminPassword
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setSession(data.session);
        setAdminEmail('');
        setAdminPassword('');
        await refreshAllLiveData();
      }
    } catch {
      setAuthError('Erreur inattendue.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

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

  const handleInvoiceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInvoiceFile(file);
    if (invoicePreviewUrl) URL.revokeObjectURL(invoicePreviewUrl);
    setInvoicePreviewUrl(URL.createObjectURL(file));

    if (stagedBatchItems.length === 0) {
      loadSampleInvoiceIntoDraft();
    }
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
      const qty = parseQty(parts[1]) || 1;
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
        uploadedInvoiceUrl = await uploadProductImageToStorage(supabase, invoiceFile);
      }

      const newProductPayloads = validRows.map((row) => {
        const qtyVal = Math.max(0, parseQty(row.qty));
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

      const { data: insertedRows, error: insertErr } = await supabase
        .from('products')
        .insert(newProductPayloads)
        .select();
      if (insertErr) throw insertErr;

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

      setProducts((prev) => {
        const archivedUpdated = prev.map((p) => {
          if (oldBatchToArchive === 'ALL_ACTIVE' && !p.is_archived && p.batch_reference !== targetBatch) {
            return { ...p, is_archived: true };
          }
          if (oldBatchToArchive !== 'NONE' && oldBatchToArchive !== 'ALL_ACTIVE' && p.batch_reference === oldBatchToArchive) {
            return { ...p, is_archived: true };
          }
          return p;
        });
        return [...(insertedRows || []), ...archivedUpdated];
      });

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
        image_url = await uploadProductImageToStorage(supabase, imageFile);
      }
      const parsedQty = parseQty(quantity);
      const parsedInitQty =
        initialQuantity !== ''
          ? parseQty(initialQuantity)
          : editingProduct
          ? parseQty(editingProduct.initial_quantity)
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
        const { data: updatedRow, error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', editingProduct.id)
          .select()
          .single();
        if (error) throw error;
        setProducts((prev) =>
          prev.map((p) => (String(p.id) === String(editingProduct.id) ? updatedRow || { ...p, ...payload } : p))
        );
        alert('Produit mis à jour avec succès !');
      } else {
        const { data: createdRow, error } = await supabase
          .from('products')
          .insert([payload])
          .select()
          .single();
        if (error) throw error;
        if (createdRow) {
          setProducts((prev) => [createdRow, ...prev]);
        }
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
    const parsedVolume = Math.max(0, parseQty(newVolume));
    setProducts((prev) =>
      prev.map((p) =>
        String(p.id) === String(id)
          ? { ...p, quantity: parsedVolume, stock_status: parsedVolume > 0 }
          : p
      )
    );
    const { error } = await supabase
      .from('products')
      .update({ quantity: parsedVolume, stock_status: parsedVolume > 0 })
      .eq('id', id);
    if (error) {
      await fetchProducts();
    }
  };

  const handleArchiveProduct = async (id, archiveState = true) => {
    const confirmMsg = archiveState
      ? 'Voulez-vous archiver ce produit ? Il restera consultable dans les archives et conservera ses données.'
      : 'Voulez-vous restaurer ce produit ?';
    if (!window.confirm(confirmMsg)) return;

    setProducts((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, is_archived: archiveState } : p))
    );
    const { error } = await supabase.from('products').update({ is_archived: archiveState }).eq('id', id);
    if (error) {
      alert(`Erreur d'archivage: ${error.message}`);
      await fetchProducts();
    }
  };

  const handleAddToCart = () => {
    if (!cartProductId) return;
    const prod = products.find((p) => String(p.id) === String(cartProductId));
    if (!prod) return;
    const qty = Math.max(0.5, parseQty(cartQty) || 0.5);
    const availableStock = parseQty(prod.quantity);

    if (qty > availableStock) {
      alert(`Quantité sélectionnée supérieure au stock disponible (${availableStock}).`);
      return;
    }

    const effectiveUnitPrice = getEffectiveBatchPrice(prod, priceMap);
    const existingIndex = cartItems.findIndex(
      (item) => String(item.productId) === String(prod.id)
    );

    if (existingIndex > -1) {
      const updated = [...cartItems];
      const nextQty = parseQty(parseQty(updated[existingIndex].qty) + qty);
      if (nextQty > availableStock) {
        alert(`Stock insuffisant pour ajouter ${qty} carton(s) supplémentaire(s).`);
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
    const qty = Math.max(0, parseQty(newQty));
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

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * parseQty(item.qty), 0);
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
      const totalSoldQty = parseQty(
        cartItems.reduce((sum, item) => sum + parseQty(item.qty), 0)
      );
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

      const { data: insertedHist, error: histErr } = await supabase
        .from('customer_history')
        .insert([
          {
            customer_id: targetCustomerId,
            date: currentDate,
            batch: saleBatchLabel,
            product_id: cartItems.length === 1 ? cartItems[0].productId : null,
            qty: totalSoldQty,
            goods: goodsDescription,
            total: cartTotal,
            paid: paidAmount,
            type: 'Sale',
            items: cartItems
          }
        ])
        .select()
        .single();
      if (histErr) throw histErr;

      for (const item of cartItems) {
        if (item.productId) {
          const selectedProd = products.find((p) => String(p.id) === String(item.productId));
          if (selectedProd) {
            const newStock = Math.max(0, parseQty(parseQty(selectedProd.quantity) - parseQty(item.qty)));
            await supabase
              .from('products')
              .update({ quantity: newStock, stock_status: newStock > 0 })
              .eq('id', selectedProd.id);
          }
        }
      }

      setProducts((prev) =>
        prev.map((p) => {
          const soldItem = cartItems.find((i) => String(i.productId) === String(p.id));
          if (!soldItem) return p;
          const nextQty = Math.max(0, parseQty(parseQty(p.quantity) - parseQty(soldItem.qty)));
          return { ...p, quantity: nextQty, stock_status: nextQty > 0 };
        })
      );

      const newHistoryEntry = insertedHist || {
        id: Date.now(),
        customer_id: targetCustomerId,
        date: currentDate,
        batch: saleBatchLabel,
        qty: totalSoldQty,
        goods: goodsDescription,
        total: cartTotal,
        paid: paidAmount,
        type: 'Sale',
        items: cartItems
      };

      if (ledgerForm.customerId === 'new') {
        setCustomers((prev) => [
          {
            id: targetCustomerId,
            name: ledgerForm.newName.trim(),
            phone: ledgerForm.newPhone.trim(),
            totalDebt: balance,
            history: [newHistoryEntry]
          },
          ...prev
        ]);
      } else {
        setCustomers((prev) =>
          prev.map((c) =>
            String(c.id) === String(targetCustomerId)
              ? {
                  ...c,
                  totalDebt: (parseFloat(c.totalDebt) || 0) + balance,
                  history: [newHistoryEntry, ...(c.history || [])]
                }
              : c
          )
        );
      }

      setLedgerForm({ customerId: '', newName: '', newPhone: '', initialPaid: '' });
      setCartItems([]);
      localStorage.removeItem(CART_STORAGE_KEY);
      await refreshAllLiveData();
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
            const newStock = parseQty(parseQty(prod.quantity) + parseQty(item.qty));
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
      const removeWholeCustomer = Boolean(customer && customer.history.length === 1);

      if (removeWholeCustomer) {
        if (
          window.confirm(
            "C'est la seule transaction de ce client. Voulez-vous également supprimer ce client de la base de données ?"
          )
        ) {
          await supabase.from('customers').delete().eq('id', customerId);
          setCustomers((prev) => prev.filter((c) => String(c.id) !== String(customerId)));
        } else {
          await supabase.from('customers').update({ total_debt: newDebt }).eq('id', customerId);
        }
      } else {
        await supabase.from('customers').update({ total_debt: newDebt }).eq('id', customerId);
      }

      await supabase.from('customer_history').delete().eq('id', historyRecord.id);

      setCustomers((prev) =>
        prev
          .filter((c) => !(removeWholeCustomer && String(c.id) === String(customerId)))
          .map((c) =>
            String(c.id) === String(customerId)
              ? {
                  ...c,
                  totalDebt: newDebt,
                  history: (c.history || []).filter((h) => h.id !== historyRecord.id)
                }
              : c
          )
      );

      alert('Vente annulée avec succès. Le stock a été mis à jour.');
      await refreshAllLiveData();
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
      const stockAdjustments = {};

      for (const editedItem of editingSale.items) {
        const originalItem = editingSale.originalItems.find(
          (i) => String(i.productId) === String(editedItem.productId)
        );
        const originalQty = originalItem ? parseQty(originalItem.qty) : 0;
        const editedQty = parseQty(editedItem.qty);
        const qtyDiff = parseQty(originalQty - editedQty);

        if (qtyDiff !== 0) {
          const prod = products.find((p) => String(p.id) === String(editedItem.productId));
          if (prod) {
            const newStock = parseQty(parseQty(prod.quantity) + qtyDiff);
            if (newStock < 0) throw new Error(`Stock insuffisant pour ${prod.name}`);
            stockAdjustments[String(prod.id)] = newStock;
            await supabase
              .from('products')
              .update({ quantity: newStock, stock_status: newStock > 0 })
              .eq('id', prod.id);
          }
        }

        newTotal += editedItem.price * editedQty;
        newTotalQty = parseQty(newTotalQty + editedQty);

        if (editedQty > 0) {
          updatedItems.push({ ...editedItem, qty: editedQty });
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

      if (Object.keys(stockAdjustments).length > 0) {
        setProducts((prev) =>
          prev.map((p) => {
            const nextQty = stockAdjustments[String(p.id)];
            if (nextQty === undefined) return p;
            return { ...p, quantity: nextQty, stock_status: nextQty > 0 };
          })
        );
      }

      setCustomers((prev) =>
        prev.map((c) =>
          String(c.id) === String(customer.id)
            ? {
                ...c,
                totalDebt: newCustomerDebt,
                history: (c.history || []).map((h) =>
                  h.id === editingSale.id
                    ? {
                        ...h,
                        items: updatedItems,
                        total: newTotal,
                        qty: newTotalQty,
                        goods: goodsDescription || 'Aucun article (Remboursé)'
                      }
                    : h
                )
              }
            : c
        )
      );

      setEditingSale(null);
      await refreshAllLiveData();
      alert('Vente modifiée avec succès. Le stock et les dettes ont été mis à jour.');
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
      const payDate = new Date().toISOString().split('T')[0];

      const { data: insertedPay, error: histErr } = await supabase
        .from('customer_history')
        .insert([
          {
            customer_id: customerId,
            date: payDate,
            batch: activeBatchLabel,
            type: 'Payment',
            paid: payAmt,
            goods: 'Debt Reconciliation',
            total: 0,
            qty: 0,
            items: []
          }
        ])
        .select()
        .single();
      if (histErr) throw histErr;

      setCustomers((prev) =>
        prev.map((c) =>
          String(c.id) === String(customerId)
            ? {
                ...c,
                totalDebt: newDebt,
                history: [
                  insertedPay || {
                    id: Date.now(),
                    customer_id: customerId,
                    date: payDate,
                    batch: activeBatchLabel,
                    type: 'Payment',
                    paid: payAmt,
                    goods: 'Debt Reconciliation',
                    total: 0,
                    qty: 0,
                    items: []
                  },
                  ...(c.history || [])
                ]
              }
            : c
        )
      );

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

      setCustomers((prev) =>
        prev.map((c) =>
          String(c.id) === String(customerId)
            ? {
                ...c,
                totalDebt: restoredDebt,
                history: (c.history || []).filter((h) => h.id !== paymentRecord.id)
              }
            : c
        )
      );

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
      const nextDate = editingPayment.date || new Date().toISOString().split('T')[0];

      const { error: custErr } = await supabase
        .from('customers')
        .update({ total_debt: updatedDebt })
        .eq('id', editingPayment.customerId);
      if (custErr) throw custErr;

      const { error: histErr } = await supabase
        .from('customer_history')
        .update({
          paid: newPaidAmount,
          date: nextDate
        })
        .eq('id', editingPayment.id);
      if (histErr) throw histErr;

      setCustomers((prev) =>
        prev.map((c) =>
          String(c.id) === String(editingPayment.customerId)
            ? {
                ...c,
                totalDebt: updatedDebt,
                history: (c.history || []).map((h) =>
                  h.id === editingPayment.id ? { ...h, paid: newPaidAmount, date: nextDate } : h
                )
              }
            : c
        )
      );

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

      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingCustomer.id
            ? { ...c, name: editingCustomer.name.trim(), phone: editingCustomer.phone.trim() }
            : c
        )
      );
      setEditingCustomer(null);
      await fetchCustomersFromSupabase();
      alert('Informations client mises à jour !');
    } catch (err) {
      alert(`Erreur mise à jour client: ${err.message}`);
    }
  };

  const getProductSoldQty = useCallback(
    (productId) => {
      return customers.reduce((acc, c) => {
        return (
          acc +
          (c.history || []).reduce((hAcc, h) => {
            if (h.items && Array.isArray(h.items)) {
              const item = h.items.find((i) => String(i.productId) === String(productId));
              return parseQty(hAcc + (item ? parseQty(item.qty) : 0));
            } else if (String(h.productId) === String(productId)) {
              return parseQty(hAcc + (parseQty(h.qty) || 1));
            }
            return hAcc;
          }, 0)
        );
      }, 0);
    },
    [customers]
  );

  const getTrueInitialQty = useCallback(
    (p) => {
      if (p.initial_quantity !== undefined && p.initial_quantity !== null && p.initial_quantity !== '') {
        return parseQty(p.initial_quantity);
      }
      return parseQty(parseQty(p.quantity) + getProductSoldQty(p.id));
    },
    [getProductSoldQty]
  );

  const totalInventoryCost = useMemo(
    () =>
      products.reduce((acc, p) => acc + (parseFloat(p.cost_price) || 0) * getTrueInitialQty(p), 0),
    [products, getTrueInitialQty]
  );

  const totalExpectedRevenue = useMemo(
    () =>
      products.reduce(
        (acc, p) => acc + getEffectiveBatchPrice(p, priceMap) * getTrueInitialQty(p),
        0
      ),
    [products, priceMap, getTrueInitialQty]
  );

  const totalPotentialRetail = useMemo(
    () =>
      products
        .filter((p) => !p.is_archived || parseQty(p.quantity) > 0)
        .reduce(
          (acc, p) => acc + getEffectiveBatchPrice(p, priceMap) * parseQty(p.quantity),
          0
        ),
    [products, priceMap]
  );

  const totalGoodsSoldCost = useMemo(
    () =>
      products.reduce((acc, p) => acc + (parseFloat(p.cost_price) || 0) * getProductSoldQty(p.id), 0),
    [products, getProductSoldQty]
  );

  const totalSalesRevenue = useMemo(
    () =>
      customers.reduce(
        (acc, c) => acc + (c.history || []).reduce((hAcc, h) => hAcc + (parseFloat(h.total) || 0), 0),
        0
      ),
    [customers]
  );

  const totalOutstandingDebt = useMemo(
    () => customers.reduce((acc, c) => acc + (parseFloat(c.totalDebt) || 0), 0),
    [customers]
  );

  const uniqueBatches = useMemo(
    () => ['ALL', ...new Set(products.map((p) => p.batch_reference).filter(Boolean))],
    [products]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        const matchesBatch = selectedBatchFilter === 'ALL' || p.batch_reference === selectedBatchFilter;
        const matchesArchiveState = showArchived ? p.is_archived : !p.is_archived;
        return matchesBatch && matchesArchiveState;
      }),
    [products, selectedBatchFilter, showArchived]
  );

  const frontPageProducts = useMemo(
    () =>
      products.filter((p) => {
        const qty = parseQty(p.quantity);
        return qty > 0 && (!p.is_archived || qty > 0);
      }),
    [products]
  );

  const ledgerBatches = useMemo(() => {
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

  const navTabs = [
    { id: 'inventory', label: 'Inventory & Batches', Icon: Package },
    { id: 'customers', label: 'Customer Ledger & Cart', Icon: Users },
    { id: 'analysis', label: 'Analyse Produits & Stock', Icon: BarChart3 },
    { id: 'storefront', label: 'Front-Page Preview', Icon: Eye }
  ];

  if (!authInitialized) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center p-4 text-xs font-bold text-gray-500">
        Chargement de la session...
      </div>
    );
  }

  if (!session) {
    return (
      <AdminAuthScreen
        adminEmail={adminEmail}
        setAdminEmail={setAdminEmail}
        adminPassword={adminPassword}
        setAdminPassword={setAdminPassword}
        authError={authError}
        authLoading={authLoading}
        onLogin={handleAdminLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-gray-900 font-sans p-3 sm:p-6 lg:p-8 relative">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/90 shadow-sm space-y-3.5 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-4">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center lg:justify-start gap-2.5 w-full lg:w-auto">
            {navTabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[54px] sm:min-h-0 px-3.5 py-2.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold rounded-xl flex flex-col sm:flex-row items-center justify-center text-center gap-1.5 sm:gap-2 transition-all border ${
                    isActive
                      ? 'bg-[#f68b1e] text-white border-[#f68b1e] shadow-xs'
                      : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200/80'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-[#f68b1e]'
                    }`}
                  />
                  <span className="leading-tight">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center lg:justify-end gap-2.5 pt-2.5 border-t border-gray-100 lg:pt-0 lg:border-t-0">
            <button
              type="button"
              onClick={toggleHideFigures}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors border ${
                !isFiguresHidden
                  ? 'bg-amber-100 text-amber-900 border-amber-200'
                  : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
              }`}
            >
              {isFiguresHidden ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Unlock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isFiguresHidden ? 'Afficher les Chiffres' : 'Masquer Chiffres'}</span>
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-3.5 py-2 text-xs font-bold bg-red-50 text-red-600 border border-red-200/80 rounded-xl hover:bg-red-100 flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" /> <span>Déconnexion</span>
            </button>
          </div>
        </div>

        <FinancialMetricsBar
          isFiguresHidden={isFiguresHidden}
          products={products}
          customers={customers}
          priceMap={priceMap}
          totalInventoryCost={totalInventoryCost}
          totalExpectedRevenue={totalExpectedRevenue}
          totalPotentialRetail={totalPotentialRetail}
          totalGoodsSoldCost={totalGoodsSoldCost}
          totalSalesRevenue={totalSalesRevenue}
          totalOutstandingDebt={totalOutstandingDebt}
        />

        {activeTab === 'inventory' && (
          <InventoryBatchTab
            invoiceFile={invoiceFile}
            invoicePreviewUrl={invoicePreviewUrl}
            invoiceBatchCode={invoiceBatchCode}
            setInvoiceBatchCode={setInvoiceBatchCode}
            oldBatchToArchive={oldBatchToArchive}
            setOldBatchToArchive={setOldBatchToArchive}
            invoiceTextLines={invoiceTextLines}
            setInvoiceTextLines={setInvoiceTextLines}
            stagedBatchItems={stagedBatchItems}
            publishingBatch={publishingBatch}
            onInvoiceFileChange={handleInvoiceFileChange}
            onLoadSampleInvoice={loadSampleInvoiceIntoDraft}
            onParseInvoiceLines={handleParseInvoiceLines}
            onAddBlankStagedRow={handleAddBlankStagedRow}
            onUpdateStagedRow={handleUpdateStagedRow}
            onRemoveStagedRow={handleRemoveStagedRow}
            onPublishNewBatch={handlePublishNewBatchFromInvoice}
            editingProduct={editingProduct}
            name={name}
            setName={setName}
            price={price}
            setPrice={setPrice}
            costPrice={costPrice}
            setCostPrice={setCostPrice}
            quantity={quantity}
            setQuantity={setQuantity}
            initialQuantity={initialQuantity}
            setInitialQuantity={setInitialQuantity}
            description={description}
            setDescription={setDescription}
            batch={batch}
            setBatch={setBatch}
            setImageFile={setImageFile}
            uploading={uploading}
            onSaveProduct={handleSaveProduct}
            onStartEditProduct={handleStartEditProduct}
            onCancelEditProduct={handleCancelEditProduct}
            onUpdateStockVolume={handleUpdateStockVolume}
            onArchiveProduct={handleArchiveProduct}
            showArchived={showArchived}
            setShowArchived={setShowArchived}
            selectedBatchFilter={selectedBatchFilter}
            setSelectedBatchFilter={setSelectedBatchFilter}
            uniqueBatches={uniqueBatches}
            filteredProducts={filteredProducts}
            priceMap={priceMap}
          />
        )}

        {activeTab === 'customers' && (
          <CustomerLedgerTab
            customers={customers}
            products={products}
            priceMap={priceMap}
            ledgerForm={ledgerForm}
            setLedgerForm={setLedgerForm}
            cartItems={cartItems}
            cartProductId={cartProductId}
            setCartProductId={setCartProductId}
            cartQty={cartQty}
            setCartQty={setCartQty}
            cartTotal={cartTotal}
            paidAmount={paidAmount}
            remainingDebt={remainingDebt}
            onAddToCart={handleAddToCart}
            onRemoveFromCart={handleRemoveFromCart}
            onUpdateCartItemQty={handleUpdateCartItemQty}
            onUpdateCartItemPrice={handleUpdateCartItemPrice}
            onFinalizeSale={handleFinalizeSale}
            ledgerBatchFilter={ledgerBatchFilter}
            setLedgerBatchFilter={setLedgerBatchFilter}
            ledgerBatches={ledgerBatches}
            editingCustomer={editingCustomer}
            setEditingCustomer={setEditingCustomer}
            onSaveCustomerEdit={handleSaveCustomerEdit}
            unlockedCustomers={unlockedCustomers}
            setUnlockedCustomers={setUnlockedCustomers}
            onUnlockCustomer={handleUnlockCustomer}
            paymentForm={paymentForm}
            setPaymentForm={setPaymentForm}
            onRecordPayment={handleRecordPayment}
            onSetEditingSale={setEditingSale}
            onDeleteSale={handleDeleteSale}
            onSetEditingPayment={setEditingPayment}
            onDeletePayment={handleDeletePayment}
          />
        )}

        {activeTab === 'analysis' && (
          <ProductBatchAnalysisTab
            products={products}
            customers={customers}
            priceMap={priceMap}
            isFiguresHidden={isFiguresHidden}
          />
        )}

        {activeTab === 'storefront' && (
          <StorefrontPreviewTab frontPageProducts={frontPageProducts} priceMap={priceMap} />
        )}
      </div>

      <AdminModals
        isPasswordModalOpen={isPasswordModalOpen}
        setIsPasswordModalOpen={setIsPasswordModalOpen}
        modalPasswordInput={modalPasswordInput}
        setModalPasswordInput={setModalPasswordInput}
        onConfirmPasswordVerification={handleConfirmPasswordVerification}
        editingPayment={editingPayment}
        setEditingPayment={setEditingPayment}
        onSavePaymentEdit={handleSavePaymentEdit}
        editingSale={editingSale}
        setEditingSale={setEditingSale}
        onSaveSaleEdit={handleSaveSaleEdit}
      />
    </div>
  );
}