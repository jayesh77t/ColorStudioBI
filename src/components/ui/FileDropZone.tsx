import React, { useRef, useState } from 'react';

interface FileDropZoneProps {
  accept: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  className?: string;
  /** Lets the parent open the picker programmatically (e.g. a "Replace" button). */
  inputRef?: React.RefObject<HTMLInputElement | null>;
  children: React.ReactNode;
}

/**
 * Drag-and-drop target that is also a real button, so keyboard and screen reader
 * users can open the file picker. The native input stays in the DOM but out of the tab order.
 */
export const FileDropZone: React.FC<FileDropZoneProps> = ({
  accept,
  onFile,
  disabled = false,
  className = '',
  inputRef,
  children,
}) => {
  const localRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? localRef;
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file && !disabled) onFile(file);
      }}
      className={`${className} ${dragging ? 'border-slate-500 bg-slate-100' : ''}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-0 rounded-[inherit] bg-transparent disabled:cursor-wait"
      >
        {children}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </div>
  );
};
