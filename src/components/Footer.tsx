import { useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';

interface FooterProps {
  canEdit: boolean;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onExport: () => void;
  onReset: () => void;
}

export function Footer({
  canEdit,
  isEditMode,
  onToggleEditMode,
  onExport,
  onReset,
}: FooterProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!isEditMode) {
      setConfirmingReset(false);
    }
  }, [isEditMode]);

  if (!canEdit) {
    return null;
  }

  const handleConfirmReset = () => {
    setConfirmingReset(false);
    onReset();
  };

  return (
    <footer className="mt-16 flex items-center justify-end gap-3">
      {isEditMode && (
        <>
          <button
            type="button"
            onClick={onExport}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#1E4D3B] hover:bg-[#E9F1EC] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
          >
            Export
          </button>

          {confirmingReset ? (
            <div
              role="group"
              aria-label="Confirm reset"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD8CE] bg-[#FCFBFA] px-2.5 py-1 text-xs whitespace-nowrap"
            >
              <button
                type="button"
                onClick={handleConfirmReset}
                className="font-semibold text-[#9E3B33] hover:opacity-80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3B33]/40 rounded"
              >
                Yes
              </button>
              <span className="text-[#DDD8CE]" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="font-medium text-[#555956] hover:text-[#181A19] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 rounded"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#555956] hover:text-[#181A19] hover:bg-[#EDEAE4] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
            >
              Reset
            </button>
          )}
        </>
      )}

      <button
        type="button"
        onClick={onToggleEditMode}
        aria-label="Edit mode"
        aria-pressed={isEditMode}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 ${
          isEditMode
            ? 'text-[#1E4D3B] bg-[#E9F1EC] hover:bg-[#DCE9E1]'
            : 'text-[#828682] hover:text-[#181A19] hover:bg-[#EDEAE4]'
        }`}
      >
        {isEditMode ? (
          <Unlock className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Lock className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </footer>
  );
}
