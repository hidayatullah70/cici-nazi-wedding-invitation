import React, { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';

interface HostPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// Encoded verification signature for the 6-digit host PIN
const EXPECTED_SIGNATURE = [24, 18, 26, 29, 24, 25];
const PIN_LENGTH = 6;

function verifyHostPin(pin: string): boolean {
  if (pin.length !== PIN_LENGTH) return false;
  for (let i = 0; i < PIN_LENGTH; i++) {
    if ((pin.charCodeAt(i) ^ 42) !== EXPECTED_SIGNATURE[i]) {
      return false;
    }
  }
  return true;
}

export const HostPinModal: React.FC<HostPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setError(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setError(null);
        setPin((prev) => prev.slice(0, -1));
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleDigit = (digit: string) => {
    setError(null);
    setPin((prev) => {
      if (prev.length >= PIN_LENGTH) return prev;
      const next = prev + digit;
      if (next.length === PIN_LENGTH) {
        if (verifyHostPin(next)) {
          window.setTimeout(() => {
            onSuccess();
          }, 80);
        } else {
          window.setTimeout(() => {
            setError('PIN salah. Silakan masukkan PIN tuan rumah yang benar.');
            setPin('');
          }, 120);
        }
      }
      return next;
    });
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 font-studio"
      role="dialog"
      aria-modal="true"
      aria-label="Masukkan PIN Tuan Rumah"
    >
      <div className="bg-[#FFFDF7] border-[2px] border-[#D9C3B0] rounded-3xl max-w-xs w-full p-6 shadow-2xl text-center relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog PIN"
          className="w-10 h-10 rounded-full hover:bg-[#FAF3E8] flex items-center justify-center absolute top-3 right-3 text-[#6E4742] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-[#FAF3E8] border border-[#E6D5C5] mx-auto flex items-center justify-center text-[#9B1C1C]">
          <Lock className="w-5 h-5" />
        </div>

        <h2 className="mt-3 font-doodle text-xl text-[#3A1212]">
          Akses Tuan Rumah
        </h2>
        <p className="mt-1 text-xs text-[#6E4742]">
          Masukkan 6 digit PIN untuk membuka Host Studio &amp; Google Sheets.
        </p>

        {/* 6-Digit PIN Indicators */}
        <div
          className="mt-5 flex items-center justify-center gap-3"
          aria-label={`${pin.length} dari ${PIN_LENGTH} digit terisi`}
        >
          {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full border-[1.8px] transition-all duration-150 ${
                  filled
                    ? 'bg-[#8B1515] border-[#8B1515] scale-110'
                    : 'bg-white border-[#B59279]'
                }`}
              />
            );
          })}
        </div>

        {error ? (
          <p className="mt-3 text-xs font-medium text-[#9B1C1C] min-h-[32px]">
            {error}
          </p>
        ) : (
          <div className="mt-3 min-h-[32px]" />
        )}

        {/* Tactile Numeric Keypad */}
        <div className="mt-2 grid grid-cols-3 gap-2.5 tabular-nums">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="min-h-[48px] rounded-xl bg-white border border-[#E6D5C5] hover:bg-[#FAF3E8] hover:border-[#B59279] active:scale-95 text-lg font-bold text-[#3A1212] transition-all cursor-pointer"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setPin('');
              setError(null);
            }}
            className="min-h-[48px] rounded-xl bg-[#FAF3E8]/70 hover:bg-[#FAF3E8] text-xs font-semibold text-[#6E4742] transition-colors cursor-pointer"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[48px] rounded-xl bg-white border border-[#E6D5C5] hover:bg-[#FAF3E8] hover:border-[#B59279] active:scale-95 text-lg font-bold text-[#3A1212] transition-all cursor-pointer"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit terakhir"
            className="min-h-[48px] rounded-xl bg-[#FAF3E8]/70 hover:bg-[#FAF3E8] text-[#4A1414] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
