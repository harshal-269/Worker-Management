import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import api from "../api/axios";

type Service = { id: number; name: string; description: string };
const button = "rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50";
const field = "w-full rounded-lg border bg-transparent px-3 py-2";
export default function AdminServices() {
  const [items, setItems] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const initial = window.setTimeout(() => {
    setLoading(true);
    api.get<Service[]>("/services").then(({data}) => { if (!cancelled) setItems(data); })
      .catch(() => { if (!cancelled) setError("Could not load services."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => { window.clearTimeout(initial); cancelled = true; };
  }, [revision]);
  function reset() { setEditing(null); setName(""); setDescription(""); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || loading) return;
    const payload = { name: name.trim(), description: description.trim() };
    if (!payload.name || !payload.description) { setError("Enter a name and description."); return; }
    if (items.some(s => s.id !== editing && s.name.trim().toLowerCase() === payload.name.toLowerCase())) { setError("A category with this name already exists."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      if (editing === null) await api.post("/services", payload);
      else await api.put(`/services/${editing}`, payload);
      setNotice("Service saved."); reset(); setRevision(v => v + 1);
    } catch { setError("Could not save service. Check the details and try again."); }
    finally { setBusy(false); }
  }
  async function remove(item: Service) {
    if (busy || loading || !window.confirm(`Delete ${item.name}? This cannot be undone.`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await api.delete(`/services/${item.id}`); if (editing === item.id) reset(); setNotice("Service deleted."); setRevision(v => v + 1); }
    catch { setError("Could not delete service. It may be linked to workers or bookings."); }
    finally { setBusy(false); }
  }
  const visible = items.filter(s => `${s.name} ${s.description ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold">Service categories</h2><p className="text-sm text-gray-500">Manage the live service catalogue.</p></div><button className={button} disabled={busy || loading} onClick={() => { setError(""); setRevision(v => v + 1); }}>Refresh</button></div>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}{notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
    <form onSubmit={save} className="space-y-3 rounded-xl border p-4 sm:p-6">
      <h3 className="font-semibold">{editing === null ? "Add service" : "Edit service"}</h3>
      <label className="block space-y-1"><span>Name</span><input className={field} required maxLength={255} value={name} onChange={e => setName(e.target.value)} disabled={busy}/></label>
      <label className="block space-y-1"><span>Description</span><textarea className={field} required maxLength={255} value={description} onChange={e => setDescription(e.target.value)} disabled={busy}/></label>
      <div className="flex flex-wrap gap-2"><button className={`${button} bg-emerald-700 text-white`} disabled={busy || loading} type="submit">{busy ? "Please wait…" : "Save service"}</button>{editing !== null && <button type="button" className={button} disabled={busy} onClick={reset}>Cancel</button>}</div>
    </form>
    <input className={field} aria-label="Search services" placeholder="Search services…" value={search} onChange={e => setSearch(e.target.value)}/>
    {loading ? <p role="status">Loading services…</p> : <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Name</th><th className="p-3">Description</th><th className="p-3">Actions</th></tr></thead><tbody>{visible.map(s => <tr key={s.id} className="border-b"><td className="p-3 font-medium">{s.name}</td><td className="p-3">{s.description}</td><td className="p-3"><div className="flex gap-2"><button className={button} disabled={busy} onClick={() => {setEditing(s.id);setName(s.name);setDescription(s.description ?? "");setError("");}}>Edit</button><button className={`${button} text-red-600`} disabled={busy} onClick={() => void remove(s)}>Delete</button></div></td></tr>)}{visible.length === 0 && <tr><td colSpan={3} className="p-5 text-center">No services found.</td></tr>}</tbody></table></div>}
  </section>;
}
