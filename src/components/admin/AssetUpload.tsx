import React, { useState } from 'react';
import { CloudUpload, Loader2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ApiError, apiFetch } from '../../services/api';
import { Card, FormField, PrimaryButton, Select, TextInput } from '../ui';
import type { Model3DAsset } from '../../types/platform';

type ModelType = 'armchair' | 'villa' | 'floorplan' | 'kiosk';
type Format = 'GLB' | 'glTF' | 'USDZ';

const ACCEPT = '.glb,.gltf,.usdz,.zip,model/gltf-binary,model/gltf+json,application/octet-stream,model/vnd.usdz+zip';

/**
 * Uploads a 3D binary straight to object storage: the API signs a PUT, the
 * browser sends the file, then the API records the asset. The file never passes
 * through the server.
 */
export const AssetUpload: React.FC<{ onUploaded: (model: Model3DAsset) => void }> = ({ onUploaded }) => {
  const { pushToast } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({ name: '', category: 'AR E-Commerce', modelType: 'armchair' as ModelType, format: 'GLB' as Format, polyCount: 15000 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      setError('Choose a GLB, glTF or USDZ file first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const presigned = await apiFetch<{ uploadUrl: string; key: string }>('/api/uploads/presign', {
        method: 'POST',
        body: { filename: file.name, contentType: file.type || 'application/octet-stream', sizeBytes: file.size },
      });

      const put = await fetch(presigned.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      });
      if (!put.ok) throw new ApiError(put.status, `Storage rejected the upload (${put.status}).`);

      const created = await apiFetch<{ model: Model3DAsset }>('/api/uploads/complete', {
        method: 'POST',
        body: {
          key: presigned.key,
          name: form.name || file.name.replace(/\.[^.]+$/, ''),
          category: form.category,
          modelType: form.modelType,
          format: form.format,
          polyCount: form.polyCount,
        },
      });
      pushToast('success', `${created.model.name} uploaded and queued for review`);
      onUploaded(created.model);
      setFile(null);
      setForm({ ...form, name: '' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <CloudUpload className="w-4 h-4 text-blue-600" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Upload a 3D asset</h2>
      </div>
      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="File" htmlFor="asset-file" required hint="GLB, glTF or USDZ, up to 200 MB." className="sm:col-span-2">
          <input
            id="asset-file"
            type="file"
            accept={ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-slate-600 dark:text-slate-300 file:me-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
          />
        </FormField>
        <FormField label="Display name" htmlFor="asset-name">
          <TextInput
            id="asset-name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Defaults to the file name"
          />
        </FormField>
        <FormField label="Category" htmlFor="asset-category">
          <TextInput id="asset-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        </FormField>
        <FormField label="Format" htmlFor="asset-format">
          <Select
            id="asset-format"
            value={form.format}
            onChange={(value) => setForm({ ...form, format: value as Format })}
            options={[
              { value: 'GLB', label: 'GLB' },
              { value: 'glTF', label: 'glTF' },
              { value: 'USDZ', label: 'USDZ' },
            ]}
            ariaLabel="Format"
          />
        </FormField>
        <FormField label="Preview type" htmlFor="asset-type">
          <Select
            id="asset-type"
            value={form.modelType}
            onChange={(value) => setForm({ ...form, modelType: value as ModelType })}
            options={[
              { value: 'armchair', label: 'Product' },
              { value: 'villa', label: 'Property' },
              { value: 'floorplan', label: 'Floor plan' },
              { value: 'kiosk', label: 'Kiosk' },
            ]}
            ariaLabel="Preview type"
          />
        </FormField>
        <div className="sm:col-span-2 flex items-center gap-3">
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
            {busy ? 'Uploading...' : 'Upload asset'}
          </PrimaryButton>
          {file && <span className="text-xs text-slate-500">{file.name} · {(file.size / 1024).toFixed(0)} KB</span>}
        </div>
      </form>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </Card>
  );
};
