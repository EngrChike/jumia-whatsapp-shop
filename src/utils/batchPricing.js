export const SAMPLE_IKENNA_INVOICE_ITEMS = [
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

export const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80';

export const normalizeItemKey = (str = '') =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const buildPriceMapByItemName = (products = []) => {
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
};

export const getEffectiveBatchPrice = (product, priceMap = {}) => {
  const key = normalizeItemKey(product?.name);
  if (key && priceMap[key] !== undefined) {
    return priceMap[key];
  }
  return parseFloat(product?.price) || 0;
};

export const getNextPaymentDate = (customer) => {
  if (!customer.history || customer.history.length === 0) return 'Aucune transaction';
  const lastTx = customer.history[0];
  let txDate = new Date(lastTx.date);
  if (isNaN(txDate.getTime())) {
    txDate = new Date();
  }
  const dueDate = new Date(txDate.getTime() + 7 * 24 * 60 * 60 * 1000);
  return dueDate.toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const compressImage = (file, maxWidth = 800, maxHeight = 800, quality = 0.75) => {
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

export const uploadProductImageToStorage = async (supabase, file) => {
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