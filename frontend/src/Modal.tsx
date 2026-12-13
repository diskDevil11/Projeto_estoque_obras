import { useState } from 'react';

export type Field = { name: string; label: string; type?: string; options?: string[]; value?: string | number; required?: boolean };

export default function Modal({ title, fields, onSubmit, onClose }: {
  title: string; fields: Field[]; onSubmit: (v: Record<string, string>) => Promise<unknown>; onClose: () => void;
}) {
  const [erro, setErro] = useState('');
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-10">
      <form
        className="bg-white rounded p-5 w-full max-w-sm space-y-3"
        onSubmit={async e => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const v: Record<string, string> = {};
          fields.forEach(x => { v[x.name] = String(f.get(x.name) ?? ''); });
          try { await onSubmit(v); onClose(); } catch (err) { setErro((err as Error).message); }
        }}
      >
        <h3 className="font-bold">{title}</h3>
        {fields.map(f => (
          <label key={f.name} className="block text-sm">
            {f.label}
            {f.options ? (
              <select name={f.name} defaultValue={f.value} className="border p-2 w-full mt-1">
                {f.options.map(o => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input name={f.name} type={f.type ?? 'text'} defaultValue={f.value} required={f.required ?? false} className="border p-2 w-full mt-1" />
            )}
          </label>
        ))}
        <p className="text-red-600 text-sm min-h-[1.25rem]">{erro}</p>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="border px-3 py-1 rounded">Cancelar</button>
          <button className="bg-blue-600 text-white px-3 py-1 rounded">Confirmar</button>
        </div>
      </form>
    </div>
  );
}
