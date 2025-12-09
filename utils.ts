import { Asset, AssetStatus } from './types';

// --- Storage Helper ---
const STORAGE_KEY = 'al_makhzon_assets';

export const getStoredAssets = (): Asset[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load assets', e);
    return [];
  }
};

export const saveAssets = (assets: Asset[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
  } catch (e) {
    console.error('Failed to save assets. Storage might be full.', e);
    alert('تنبيه: مساحة التخزين ممتلئة، قد لا يتم حفظ البيانات الجديدة.');
  }
};

export const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr: string | undefined) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// --- Excel Helper ---
// Assuming XLSX is loaded globally via CDN in index.html
declare const XLSX: any;

export const exportToExcel = (assets: Asset[], fileNamePrefix: string = 'Inventory_Report') => {
  if (typeof XLSX === 'undefined') {
    alert('مكتبة Excel غير محملة. تأكد من الاتصال بالإنترنت.');
    return;
  }

  const data = assets.map(a => ({
    'رقم الأصل': a.assetCode,
    'الاسم': a.name,
    'القسم': a.department,
    'الموقع': a.location,
    'الحالة': a.status,
    'تاريخ الشراء': a.purchaseDate,
    'الرقم التسلسلي': a.serialNumber,
    'الملاحظات': a.notes,
    'آخر جرد': a.lastChecked ? formatDateTime(a.lastChecked) : 'لم يتم',
    'تم الجرد بواسطة': a.checkedBy || '-',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  
  // RTL option for sheet
  if(!wb.Workbook) wb.Workbook = {};
  if(!wb.Workbook.Views) wb.Workbook.Views = [];
  if(!wb.Workbook.Views[0]) wb.Workbook.Views[0] = {};
  wb.Workbook.Views[0].RTL = true;

  XLSX.utils.book_append_sheet(wb, ws, "البيانات");
  XLSX.writeFile(wb, `${fileNamePrefix}_${new Date().toISOString().slice(0,10)}.xlsx`);
};

export const exportScanLog = (logEntries: {asset: Asset, scannedAt: string}[]) => {
    if (typeof XLSX === 'undefined') {
        alert('مكتبة Excel غير محملة.');
        return;
    }

    const data = logEntries.map(entry => ({
        'وقت المسح': formatDateTime(entry.scannedAt),
        'رقم الأصل': entry.asset.assetCode,
        'الاسم': entry.asset.name,
        'الرقم التسلسلي': entry.asset.serialNumber,
        'القسم': entry.asset.department,
        'الحالة': entry.asset.status
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    
    if(!wb.Workbook) wb.Workbook = {};
    if(!wb.Workbook.Views) wb.Workbook.Views = [];
    if(!wb.Workbook.Views[0]) wb.Workbook.Views[0] = {};
    wb.Workbook.Views[0].RTL = true;

    XLSX.utils.book_append_sheet(wb, ws, "سجل المسح");
    XLSX.writeFile(wb, `Scan_Log_${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.xlsx`);
}

export const importFromExcel = (file: File): Promise<Asset[]> => {
  return new Promise((resolve, reject) => {
    if (typeof XLSX === 'undefined') {
      reject('Library not loaded');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet);
        
        const mappedAssets: Asset[] = jsonData.map((row: any) => ({
          id: crypto.randomUUID(),
          assetCode: row['رقم الأصل'] || row['Asset ID'] || crypto.randomUUID().slice(0,6),
          name: row['الاسم'] || row['Name'] || 'غير مسمى',
          department: row['القسم'] || row['Department'] || 'عام',
          location: row['الموقع'] || row['Location'] || '',
          status: (Object.values(AssetStatus).includes(row['الحالة']) ? row['الحالة'] : AssetStatus.Good),
          purchaseDate: row['تاريخ الشراء'] || new Date().toISOString(),
          serialNumber: row['الرقم التسلسلي'] || '',
          notes: row['الملاحظات'] || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
        
        resolve(mappedAssets);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsBinaryString(file);
  });
};