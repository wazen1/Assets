import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface ScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  continuous?: boolean;
}

// Declare external library
declare const Html5Qrcode: any;

const Scanner: React.FC<ScannerProps> = ({ onScan, onClose, continuous = false }) => {
  const [error, setError] = useState<string>('');
  const scannerRef = useRef<any>(null);
  const lastScannedRef = useRef<string | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const readerElementId = 'reader';

  useEffect(() => {
    let html5QrCode: any;

    const startScanner = async () => {
      try {
        if (typeof Html5Qrcode === 'undefined') {
          setError('مكتبة المسح غير متوفرة. تأكد من الاتصال بالإنترنت.');
          return;
        }

        html5QrCode = new Html5Qrcode(readerElementId);
        scannerRef.current = html5QrCode;

        const config = { fps: 10, qrbox: { width: 250, height: 250 } };
        
        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          (decodedText: string) => {
            // Success callback
            const now = Date.now();
            // Prevent duplicate scans within 2 seconds
            if (decodedText === lastScannedRef.current && (now - lastScanTimeRef.current < 2000)) {
                return;
            }

            lastScannedRef.current = decodedText;
            lastScanTimeRef.current = now;
            onScan(decodedText);

            if (!continuous) {
                html5QrCode.stop().then(() => {
                    // Stopped
                }).catch((err: any) => console.error("Failed to stop", err));
            }
          },
          (errorMessage: string) => {
            // parse error, ignore for better UX
          }
        );
      } catch (err) {
        console.error("Error starting scanner", err);
        setError('تعذر الوصول للكاميرا. يرجى التحقق من الصلاحيات.');
      }
    };

    startScanner();

    return () => {
      if (scannerRef.current) {
        try {
            if(scannerRef.current.isScanning) {
                 scannerRef.current.stop().catch((e:any) => console.error(e));
            }
        } catch(e) { /* ignore */ }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      <div className="absolute top-4 right-4 z-50">
        <button onClick={onClose} className="p-2 bg-white/20 rounded-full text-white backdrop-blur-sm">
          <X size={24} />
        </button>
      </div>
      
      <div id={readerElementId} className="w-full max-w-md h-[400px] bg-black"></div>
      
      {error && (
        <div className="absolute bottom-10 px-4 py-2 bg-red-500/80 text-white rounded-lg">
          {error}
        </div>
      )}
      
      <div className="absolute bottom-20 text-white/70 text-sm text-center">
        {continuous 
            ? "الوضع المستمر: سيتم تسجيل الأصول تلقائياً"
            : "وجّه الكاميرا نحو رمز QR"
        }
      </div>
    </div>
  );
};

export default Scanner;