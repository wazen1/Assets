import React from 'react';
import { Asset, AssetStatus } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Download, Upload, Plus } from 'lucide-react';
import { exportToExcel, importFromExcel } from '../utils';

interface DashboardProps {
  assets: Asset[];
  onImport: (assets: Asset[]) => void;
  onAddAsset: () => void;
}

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#6B7280']; // Green, Amber, Red, Gray

const Dashboard: React.FC<DashboardProps> = ({ assets, onImport, onAddAsset }) => {
  // Calculate Stats
  const total = assets.length;
  const statusCounts = assets.reduce((acc, curr) => {
    acc[curr.status] = (acc[curr.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.keys(statusCounts).map((key) => ({
    name: key,
    value: statusCounts[key],
  }));

  // Dept Stats
  const deptCounts = assets.reduce((acc, curr) => {
    const dept = curr.department || 'غير محدد';
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const barData = Object.keys(deptCounts).map(key => ({
    name: key,
    assets: deptCounts[key]
  })).sort((a,b) => b.assets - a.assets).slice(0, 5); // Top 5 depts

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const imported = await importFromExcel(e.target.files[0]);
        if (window.confirm(`تم العثور على ${imported.length} أصل. هل تريد استيرادها؟`)) {
          onImport(imported);
        }
      } catch (err) {
        alert('حدث خطأ أثناء قراءة الملف. تأكد من الصيغة.');
        console.error(err);
      }
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-r-4 border-primary-500">
          <p className="text-gray-500 dark:text-gray-400 text-xs">إجمالي الأصول</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{total}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-r-4 border-green-500">
          <p className="text-gray-500 dark:text-gray-400 text-xs">حالة جيدة</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{statusCounts[AssetStatus.Good] || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-r-4 border-amber-500">
          <p className="text-gray-500 dark:text-gray-400 text-xs">تحت الصيانة</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{statusCounts[AssetStatus.Maintenance] || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border-r-4 border-red-500">
          <p className="text-gray-500 dark:text-gray-400 text-xs">معطل / مفقود</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{(statusCounts[AssetStatus.Broken] || 0) + (statusCounts[AssetStatus.Lost] || 0)}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button 
          onClick={onAddAsset}
          className="flex items-center justify-center p-4 bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow transition"
        >
          <Plus className="ml-2" />
          تسجيل أصل جديد
        </button>
        <button 
          onClick={() => exportToExcel(assets)}
          className="flex items-center justify-center p-4 bg-green-600 hover:bg-green-700 text-white rounded-xl shadow transition"
        >
          <Download className="ml-2" />
          تصدير التقرير (Excel)
        </button>
        <label className="flex items-center justify-center p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow transition cursor-pointer">
          <Upload className="ml-2" />
          <span>استيراد بيانات (Excel)</span>
          <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} />
        </label>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm h-72">
          <h3 className="text-lg font-semibold mb-4 text-gray-700 dark:text-gray-200">توزيع الحالات</h3>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px' }} />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm h-72">
          <h3 className="text-lg font-semibold mb-4 text-gray-700 dark:text-gray-200">الأقسام الأكثر حيازة</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} layout="vertical" margin={{ left: 30, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#374151" opacity={0.2} />
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={100} tick={{fill: '#6B7280', fontSize: 12}} />
              <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px' }} />
              <Bar dataKey="assets" fill="#0ea5e9" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;