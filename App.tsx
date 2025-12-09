import React, { useState, useEffect, useRef } from 'react';
import { Asset, AssetStatus, User } from './types';
import { getStoredAssets, saveAssets, exportScanLog, formatDateTime } from './utils';
import { 
  LayoutDashboard, 
  ScanLine, 
  List, 
  Plus, 
  Search, 
  Moon, 
  Sun, 
  LogOut, 
  FileSpreadsheet,
  X,
  Trash2,
  CheckCircle,
  Table,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import AssetForm from './components/AssetForm';
import Dashboard from './components/Dashboard';
import Scanner from './components/Scanner';

type View = 'dashboard' | 'list' | 'form';

export default function App() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [view, setView] = useState<View>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  
  // Scanner & Session State
  const [showScanner, setShowScanner] = useState(false);
  const [scanLog, setScanLog] = useState<{asset: Asset, scannedAt: string}[]>([]);
  const [lastScannedMessage, setLastScannedMessage] = useState<string | null>(null);
  const [showLiveSheet, setShowLiveSheet] = useState(false); // To toggle table view in scanner

  // Asset Management
  const [editingAsset, setEditingAsset] = useState<Asset | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    const loaded = getStoredAssets();
    setAssets(loaded);
    
    // Check dark mode preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '1234' || pin === '0000') {
      setIsAuthenticated(true);
    } else {
      alert('رمز الدخول غير صحيح (جرب 1234)');
    }
  };

  const handleSaveAsset = (asset: Asset) => {
    let updatedAssets;
    if (editingAsset) {
      updatedAssets = assets.map(a => a.id === asset.id ? asset : a);
    } else {
      updatedAssets = [asset, ...assets];
    }
    setAssets(updatedAssets);
    saveAssets(updatedAssets);
    setView('list');
    setEditingAsset(undefined);
  };

  const handleDeleteAsset = (id: string) => {
    const updated = assets.filter(a => a.id !== id);
    setAssets(updated);
    saveAssets(updated);
    setView('list');
    setEditingAsset(undefined);
  };

  const handleImport = (importedAssets: Asset[]) => {
    // Merge logic: avoid duplicates by Asset Code
    const existingCodes = new Set(assets.map(a => a.assetCode));
    const newUnique = importedAssets.filter(a => !existingCodes.has(a.assetCode));
    
    const combined = [...newUnique, ...assets];
    setAssets(combined);
    saveAssets(combined);
    alert(`تم استيراد ${newUnique.length} أصل جديد.`);
  };

  const handleScan = (code: string) => {
    const asset = assets.find(a => a.assetCode === code);
    
    if (asset) {
      // 1. Update Asset Status locally
      const updatedAsset = { 
        ...asset, 
        lastChecked: new Date().toISOString(),
        status: AssetStatus.Good // Auto-mark as good when scanned
      };
      
      const updatedList = assets.map(a => a.id === asset.id ? updatedAsset : a);
      setAssets(updatedList);
      saveAssets(updatedList);

      // 2. Add to Session Log (Check duplicates in current session)
      const alreadyInSession = scanLog.some(log => log.asset.id === asset.id);
      
      if (!alreadyInSession) {
         // Add to TOP of list
         setScanLog(prev => [{ asset: updatedAsset, scannedAt: new Date().toISOString() }, ...prev]);
         setLastScannedMessage(`تم تسجيل: ${asset.name}`);
         // Play beep
         const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'); // Simple beep
         audio.play().catch(() => {});
      } else {
         setLastScannedMessage(`تم تسجيله مسبقاً: ${asset.name}`);
      }

      // Hide message after 2s
      setTimeout(() => setLastScannedMessage(null), 2000);

    } else {
      setLastScannedMessage(`أصل غير موجود: ${code}`);
      // Error sound
      setTimeout(() => setLastScannedMessage(null), 3000);
    }
  };

  // Filtered Assets for List View
  const filteredAssets = assets.filter(a => {
    const matchesSearch = a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          a.assetCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          a.serialNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary-600 mb-2">المخزون الذكي</h1>
            <p className="text-gray-500 dark:text-gray-400">نظام إدارة الأصول المتكامل</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">رمز الدخول</label>
              <input 
                type="password" 
                value={pin}
                onChange={e => setPin(e.target.value)}
                className="w-full text-center text-2xl tracking-widest p-3 border rounded-xl dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-primary-500"
                placeholder="****"
                maxLength={4}
              />
            </div>
            <button type="submit" className="w-full bg-primary-600 text-white p-3 rounded-xl font-bold hover:bg-primary-700 transition">
              دخول
            </button>
            <p className="text-center text-xs text-gray-400">الرمز الافتراضي: 1234</p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20 transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">
              م
            </div>
            <h1 className="text-lg font-bold text-gray-800 dark:text-white">المخزون الذكي</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300">
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={() => setIsAuthenticated(false)} className="p-2 rounded-full hover:bg-red-50 text-red-500">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto p-4">
        
        {view === 'dashboard' && (
          <Dashboard 
            assets={assets} 
            onImport={handleImport} 
            onAddAsset={() => {
              setEditingAsset(undefined);
              setView('form');
            }}
          />
        )}

        {view === 'form' && (
          <AssetForm 
            initialData={editingAsset} 
            onSave={handleSaveAsset} 
            onCancel={() => setView('dashboard')}
            onDelete={handleDeleteAsset}
          />
        )}

        {view === 'list' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-3 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="بحث باسم الأصل، الكود، أو الرقم التسلسلي..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              <select 
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="all">جميع الحالات</option>
                {Object.values(AssetStatus).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAssets.map(asset => (
                <div 
                  key={asset.id} 
                  onClick={() => { setEditingAsset(asset); setView('form'); }}
                  className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 cursor-pointer hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-600 dark:text-gray-300">
                      {asset.assetCode}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      asset.status === AssetStatus.Good ? 'bg-green-100 text-green-700' :
                      asset.status === AssetStatus.Maintenance ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {asset.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-800 dark:text-white mb-1">{asset.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{asset.department} - {asset.location}</p>
                  
                  {asset.lastChecked && (
                    <div className="flex items-center text-xs text-green-600 mt-2">
                      <CheckCircle size={12} className="ml-1" />
                      تم الجرد: {new Date(asset.lastChecked).toLocaleDateString('ar-EG')}
                    </div>
                  )}
                </div>
              ))}
              
              {filteredAssets.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-400">
                  لا توجد أصول مطابقة للبحث
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Button (Scanner) */}
      <button 
        onClick={() => setShowScanner(true)}
        className="fixed bottom-24 left-6 w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-700 transition-transform hover:scale-105 z-20"
      >
        <ScanLine size={28} />
      </button>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t dark:border-gray-700 px-6 py-2 z-20">
        <div className="flex justify-around items-center">
          <button 
            onClick={() => setView('dashboard')}
            className={`flex flex-col items-center p-2 rounded-lg ${view === 'dashboard' ? 'text-primary-600' : 'text-gray-400'}`}
          >
            <LayoutDashboard size={24} />
            <span className="text-xs mt-1">الرئيسية</span>
          </button>
          
          <div className="w-12"></div> {/* Spacer for FAB */}

          <button 
            onClick={() => setView('list')}
            className={`flex flex-col items-center p-2 rounded-lg ${view === 'list' ? 'text-primary-600' : 'text-gray-400'}`}
          >
            <List size={24} />
            <span className="text-xs mt-1">الأصول</span>
          </button>
        </div>
      </nav>

      {/* Scanner Modal */}
      {showScanner && (
        <Scanner 
          onScan={handleScan} 
          onClose={() => setShowScanner(false)} 
          continuous={true}
        />
      )}

      {/* Scanner Overlay UI (Toast & Live Sheet) */}
      {showScanner && (
        <div className="fixed inset-0 z-[60] pointer-events-none flex flex-col justify-between">
           {/* Top Toast */}
           <div className="pt-16 px-4 flex justify-center">
              {lastScannedMessage && (
                  <div className={`px-6 py-3 rounded-full shadow-lg font-bold animate-bounce ${
                      lastScannedMessage.includes('غير موجود') ? 'bg-red-500 text-white' : 
                      lastScannedMessage.includes('مسبقاً') ? 'bg-amber-500 text-white' :
                      'bg-green-500 text-white'
                  }`}>
                      {lastScannedMessage}
                  </div>
              )}
           </div>

           {/* Live Sheet Panel */}
           <div className={`pointer-events-auto bg-white dark:bg-gray-900 rounded-t-2xl shadow-[0_-5px_20px_rgba(0,0,0,0.3)] transition-all duration-300 flex flex-col ${showLiveSheet ? 'h-[60vh]' : 'h-auto pb-8'}`}>
             
             {/* Handle / Header */}
             <div 
               className="flex items-center justify-between p-4 border-b dark:border-gray-700 cursor-pointer"
               onClick={() => setShowLiveSheet(!showLiveSheet)}
             >
                <div className="flex items-center gap-2">
                    <Table size={20} className="text-green-600" />
                    <span className="font-bold text-gray-800 dark:text-white">
                        شيت الجرد المباشر 
                        <span className="mr-2 text-sm font-normal text-gray-500">({scanLog.length})</span>
                    </span>
                </div>
                {showLiveSheet ? <ChevronDown size={20} className="text-gray-500" /> : <ChevronUp size={20} className="text-gray-500" />}
             </div>

             {/* Table Content (Visible only when expanded) */}
             {showLiveSheet && (
                <div className="flex-1 overflow-auto p-0 bg-gray-50 dark:bg-gray-800">
                    <table className="w-full text-sm text-right">
                        <thead className="bg-gray-100 dark:bg-gray-700 sticky top-0">
                            <tr>
                                <th className="p-3 text-gray-600 dark:text-gray-300 font-semibold border-b dark:border-gray-600">الوقت</th>
                                <th className="p-3 text-gray-600 dark:text-gray-300 font-semibold border-b dark:border-gray-600">الأصل</th>
                                <th className="p-3 text-gray-600 dark:text-gray-300 font-semibold border-b dark:border-gray-600">الرقم</th>
                                <th className="p-3 text-gray-600 dark:text-gray-300 font-semibold border-b dark:border-gray-600">الحالة</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-700">
                            {scanLog.map((log, idx) => (
                                <tr key={idx} className="bg-white dark:bg-gray-800">
                                    <td className="p-3 text-gray-600 dark:text-gray-400 font-mono dir-ltr text-left">
                                        {formatDateTime(log.scannedAt).split(',')[1]}
                                    </td>
                                    <td className="p-3 text-gray-800 dark:text-white font-medium">{log.asset.name}</td>
                                    <td className="p-3 text-gray-500 dark:text-gray-400 font-mono text-xs">{log.asset.assetCode}</td>
                                    <td className="p-3">
                                        <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">
                                            {log.asset.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {scanLog.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-gray-400">
                                        لم يتم مسح أي عناصر بعد
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
             )}

             {/* Footer Actions */}
             <div className="p-4 bg-white dark:bg-gray-900 border-t dark:border-gray-700 flex gap-3">
                 <button 
                     onClick={() => exportScanLog(scanLog)}
                     disabled={scanLog.length === 0}
                     className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                     <FileSpreadsheet size={18} />
                     تحميل ملف Excel
                 </button>
                 <button 
                     onClick={() => {
                        if(window.confirm('هل أنت متأكد من مسح السجل الحالي؟')) setScanLog([]);
                     }}
                     disabled={scanLog.length === 0}
                     className="px-4 py-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 disabled:opacity-50"
                 >
                     <Trash2 size={20} />
                 </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
}