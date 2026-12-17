import { useId, useState, type ChangeEvent } from 'react';
import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { assetUrl } from '../utils/asset';
import { compressImageFile } from '../utils/files';

interface ImageInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  required?: boolean;
}

export default function ImageInput({ label, value, onChange, helper, required = false }: ImageInputProps) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await compressImageFile(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process this image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-input">
      <span className="form-label">
        {label}
        {required ? <span className="req"> *</span> : null}
      </span>
      <div className="image-input__box">
        <div className="image-input__preview">
          {value ? (
            <img src={assetUrl(value)} alt={`${label} preview`} />
          ) : (
            <span className="image-input__placeholder">
              <ImagePlus size={26} aria-hidden="true" />
              No image selected
            </span>
          )}
        </div>
        <div className="image-input__controls">
          <input
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="visually-hidden"
            onChange={handleFile}
            disabled={busy}
          />
          <label htmlFor={inputId} className={`btn btn-outline-ink btn-sm${busy ? ' is-disabled' : ''}`}>
            {busy ? (
              <LoaderCircle size={15} className="spin" aria-hidden="true" />
            ) : (
              <Upload size={15} aria-hidden="true" />
            )}
            {busy ? 'Processing…' : value ? 'Replace Image' : 'Upload Image'}
          </label>
          {value ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>
              <Trash2 size={15} aria-hidden="true" /> Remove
            </button>
          ) : null}
          <small className="form-hint">{helper ?? 'JPG, PNG or WebP, up to 5 MB. Images are resized and stored in this browser.'}</small>
          {error ? <span className="field-error">{error}</span> : null}
        </div>
      </div>
    </div>
  );
}
