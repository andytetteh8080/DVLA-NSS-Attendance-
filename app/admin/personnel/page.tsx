"use client";

import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { UserPlus, Download, Printer, Trash2, ArrowLeft, Copy, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/lib/ids";
import { getBaseUrl } from "@/lib/baseUrl";

interface Personnel {
    _id: Id<"employees">;
    name: string;
    staffId: string;
    qrToken: string;
    departmentName: string;
    email: string;
    phone: string;
}

async function copyText(value: string): Promise<boolean> {
    try {
        if (navigator?.clipboard?.writeText) {
            await navigator.clipboard.writeText(value);
            return true;
        }
    } catch {}
    try {
        const input = document.createElement("textarea");
        input.value = value;
        input.style.position = "fixed";
        input.style.opacity = "0";
        input.style.pointerEvents = "none";
        document.body.appendChild(input);
        input.focus();
        input.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(input);
        return ok;
    } catch {
        return false;
    }
}

export default function PersonnelManagementPage() {
    const personnelData = useQuery(api.employees.list, {}) as
        | Personnel[]
        | undefined;
    const departmentsData = useQuery(api.departments.list, {}) as
        | { _id: Id<"departments">; name: string }[]
        | undefined;
    const addEmployee = useMutation(api.employees.add);
    const removeEmployee = useMutation(api.employees.remove);

    const personnelList = useMemo(() => personnelData ?? [], [personnelData]);
    const departments = useMemo(() => departmentsData ?? [], [departmentsData]);

    const [name, setName] = useState("");
    const [staffId, setStaffId] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [departmentName, setDepartmentName] = useState("");
    const [selectedPersonnel, setSelectedPersonnel] = useState<Personnel | null>(null);
    const [copied, setCopied] = useState(false);

    const handleAddPersonnel = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !email || !departmentName) return;

        const res = (await addEmployee({
            name,
            email,
            phone,
            departmentName,
            staffId: staffId || undefined,
        })) as { employeeId: Id<"employees">; staffId: string; qrToken: string };

        const newPersonnel: Personnel = {
            _id: res.employeeId,
            name,
            staffId: res.staffId,
            qrToken: res.qrToken,
            departmentName,
            email,
            phone,
        };

        setSelectedPersonnel(newPersonnel);
        setCopied(false);
        setName("");
        setStaffId("");
        setEmail("");
        setPhone("");
        setDepartmentName("");
    };

    const deletePersonnel = (id: Id<"employees">) => {
        removeEmployee({ employeeId: id });
        if (selectedPersonnel?._id === id) setSelectedPersonnel(null);
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans">
            <div className="mx-auto max-w-5xl">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <Link href="/admin" className="mb-2 flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-green-600 transition-colors">
                            <ArrowLeft size={14} /> Back to Dashboard
                        </Link>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Personnel QR Management</h1>
                        <p className="text-sm text-slate-500">Generate and manage attendance tags for {personnelList.length} staff.</p>
                    </div>

                    <div className="rounded-lg bg-green-50 px-4 py-2 border border-green-100">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-green-600">Total Registered</p>
                        <p className="text-xl font-bold text-green-700">{personnelList.length}</p>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {/* Form */}
                    <div className="md:col-span-1">
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
                                <UserPlus size={16} className="text-green-600" /> Register New Personnel
                            </h2>
                            <form onSubmit={handleAddPersonnel} className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="e.g. John Doe"
                                        className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Staff ID</label>
                                    <input
                                        type="text"
                                        value={staffId}
                                        onChange={(e) => setStaffId(e.target.value)}
                                        placeholder="e.g. DVLA-NSS-001"
                                        className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Department</label>
                                    <select
                                        value={departmentName}
                                        onChange={(e) => setDepartmentName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                                    >
                                        <option value="">Select department</option>
                                        {departments.map((d) => (
                                            <option key={d._id} value={d.name}>{d.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Email</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="e.g. andy@example.com"
                                        className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone</label>
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="+233 20 000 0000"
                                        className="w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="w-full rounded-lg bg-green-600 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-green-700 active:scale-95"
                                >
                                    Generate QR Tag
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* List */}
                    <div className="md:col-span-2">
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                                <h2 className="text-sm font-bold text-slate-800">Personnel Records</h2>
                            </div>
                            <div className="max-h-[500px] overflow-y-auto">
                                {personnelList.length === 0 ? (
                                    <div className="px-6 py-12 text-center">
                                        <p className="text-sm text-slate-400 italic">No personnel registered yet.</p>
                                    </div>
                                ) : (
                                    <table className="w-full border-collapse text-left">
                                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            <tr>
                                                <th className="px-6 py-3">Personnel</th>
                                                <th className="px-6 py-3">Staff ID</th>
                                                <th className="px-6 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {personnelList.map((p) => (
                                                <tr key={p._id} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="text-sm font-semibold text-slate-700">{p.name}</div>
                                                        <div className="text-[10px] text-slate-400 font-mono italic">{p.qrToken}</div>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-slate-600">{p.staffId}</td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedPersonnel(p);
                                                                    setCopied(false);
                                                                }}
                                                                className="rounded-md p-1.5 text-slate-400 hover:bg-green-50 hover:text-green-600 transition-colors"
                                                                title="View/Print QR"
                                                            >
                                                                <Printer size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() => deletePersonnel(p._id)}
                                                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                                title="Delete"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Modal/Overlay for QR Preview */}
                {selectedPersonnel && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
                        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl">
                            <h3 className="text-lg font-bold text-slate-900 mb-1">{selectedPersonnel.name}</h3>
                            <p className="text-xs text-slate-500 mb-6 tracking-wide">Official NSS Identification Tag</p>

                            {(() => {
                                const url = `${getBaseUrl()}/checkin/${selectedPersonnel.qrToken}`;

                                const handleCopy = async () => {
                                    const ok = await copyText(url);
                                    if (!ok) return;
                                    setCopied(true);
                                    setTimeout(() => setCopied(false), 2000);
                                };

                                return (
                                    <>
                                        <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-xl bg-slate-100 p-4 mb-4 shadow-inner border border-slate-200">
                                            <QRCodeSVG value={url} size={160} />
                                        </div>
                                        <div className="mb-6 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-left border border-slate-100">
                                            <div className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px] font-mono text-slate-600">
                                                {url}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleCopy}
                                                className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-xs font-semibold transition ${
                                                    copied
                                                        ? "border-green-200 bg-green-50 text-green-700"
                                                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                                }`}
                                                title={copied ? "Link copied" : "Copy check-in link"}
                                            >
                                                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                            </button>
                                        </div>
                                    </>
                                );
                            })()}

                            <div className="mb-8 rounded-lg bg-slate-50 p-3 text-left border border-slate-100">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-slate-400 leading-tight">Staff ID</p>
                                        <p className="text-xs font-bold text-slate-700">{selectedPersonnel.staffId}</p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-slate-400 leading-tight">Token</p>
                                        <p className="text-xs font-bold font-mono text-slate-700">{selectedPersonnel.qrToken}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        setSelectedPersonnel(null);
                                        setCopied(false);
                                    }}
                                    className="flex-1 rounded-lg border border-slate-200 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    Close
                                </button>
                                <button
                                    className="flex-1 rounded-lg bg-green-600 py-2 text-sm font-bold text-white shadow-md hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                                >
                                    <Download size={14} /> Download
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
