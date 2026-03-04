import React, { useState, useEffect, useCallback } from 'react';
import { Users, Search, ChevronLeft, ChevronRight, Loader2, Mail, UserCheck, Shield, BookOpen, Plus, X, Eye, EyeOff, AlertCircle, CheckCircle2, Lock, Calendar, Edit2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

const PAGE_SIZE = 15;

const SuperUserUsersPage = () => {
    const { brandColor } = useBranding();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [roleCounts, setRoleCounts] = useState({ admin: 0, proctor: 0, candidate: 0 });
    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('CREATE'); // 'CREATE' or 'EDIT'
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [form, setForm] = useState({ firstName: '', lastName: '', email: '', dob: '', role: 'CANDIDATE', isActive: true });
    const [formError, setFormError] = useState('');
    const [formSuccess, setFormSuccess] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [showGenPassword, setShowGenPassword] = useState(false);

    const fetchUsers = useCallback(async (page, query, role, status) => {
        setLoading(true);
        try {
            const res = await api.get('/api/superuser/users', {
                params: {
                    page,
                    limit: PAGE_SIZE,
                    search: query || undefined,
                    role: role || undefined,
                    status: status || undefined
                }
            });
            setUsers(res.data.data);
            setTotal(res.data.total);
            if (res.data.roleCounts) setRoleCounts(res.data.roleCounts);
        } catch (err) {
            console.error('Failed to fetch users:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers(currentPage, search, roleFilter, statusFilter);
    }, [currentPage, search, roleFilter, statusFilter, fetchUsers]);

    const handleSearch = (e) => {
        if (e.key === 'Enter') {
            setSearch(searchInput);
            setCurrentPage(1);
        }
    };

    const clearFilters = () => {
        setSearch('');
        setSearchInput('');
        setRoleFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const openCreateModal = () => {
        setModalMode('CREATE');
        setSelectedUserId(null);
        setForm({ firstName: '', lastName: '', email: '', dob: '', role: 'CANDIDATE', isActive: true });
        setFormError('');
        setFormSuccess('');
        setShowGenPassword(false);
        setShowModal(true);
    };

    const openEditModal = (user) => {
        setModalMode('EDIT');
        setSelectedUserId(user._id);
        setForm({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            dob: user.dob ? new Date(user.dob).toISOString().split('T')[0] : '',
            role: user.role,
            isActive: user.isActive !== false
        });
        setFormError('');
        setFormSuccess('');
        setShowModal(true);
    };

    const closeModal = () => {
        if (submitting) return;
        setShowModal(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setSubmitting(true);
        try {
            if (modalMode === 'CREATE') {
                const res = await api.post('/api/superuser/users', form);
                const { generatedPassword } = res.data;
                setFormSuccess(`User created! Password: ${generatedPassword}`);
                fetchUsers(1, search, roleFilter, statusFilter);
                setCurrentPage(1);
            } else {
                await api.patch(`/api/superuser/users/${selectedUserId}`, {
                    firstName: form.firstName,
                    lastName: form.lastName,
                    dob: form.dob,
                    role: form.role,
                    isActive: form.isActive
                });
                setFormSuccess('User details updated successfully!');
                fetchUsers(currentPage, search, roleFilter, statusFilter);
            }
            setTimeout(() => setShowModal(false), modalMode === 'CREATE' ? 3000 : 1500);
        } catch (err) {
            setFormError(err.response?.data?.message || `Failed to ${modalMode === 'CREATE' ? 'create' : 'update'} user. Please try again.`);
        } finally {
            setSubmitting(false);
        }
    };

    // Compute the password preview (only for creation)
    const previewPassword = modalMode === 'CREATE' && form.firstName && form.dob
        ? `${form.firstName.trim().toLowerCase().replace(/\s+/g, '')}${new Date(form.dob).getFullYear()}`
        : null;

    const getRoleBadge = (role) => {
        switch (role) {
            case 'ADMIN':
                return { label: 'Admin', color: 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800', icon: Shield };
            case 'PROCTOR':
                return { label: 'Proctor', color: 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800', icon: UserCheck };
            case 'CANDIDATE':
                return { label: 'Candidate', color: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800', icon: BookOpen };
            default:
                return { label: role, color: 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-300', icon: Users };
        }
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const hasFilters = search || roleFilter || statusFilter;

    return (
        <div className="min-h-screen bg-transparent p-4 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div
                            className="p-3 rounded-2xl shadow-lg text-white"
                            style={{ backgroundColor: brandColor, boxShadow: `0 10px 15px -3px ${brandColor}33` }}
                        >
                            <Users size={24} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">User Management</h1>
                            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mt-0.5">
                                Total <span className="font-bold text-slate-800 dark:text-slate-200">{total}</span> system users
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all"
                        style={{ backgroundColor: brandColor, boxShadow: `0 8px 20px -4px ${brandColor}55` }}
                    >
                        <Plus size={18} />
                        Create User
                    </button>
                </div>

                {/* Role Summary Cards */}
                <div className="grid grid-cols-3 gap-4">
                    {[
                        { label: 'Admins', value: roleCounts.admin, icon: Shield, color: 'indigo', roleVal: 'ADMIN' },
                        { label: 'Proctors', value: roleCounts.proctor, icon: UserCheck, color: 'emerald', roleVal: 'PROCTOR' },
                        { label: 'Candidates', value: roleCounts.candidate, icon: BookOpen, color: 'blue', roleVal: 'CANDIDATE' },
                    ].map(card => (
                        <button
                            key={card.roleVal}
                            onClick={() => { setRoleFilter(roleFilter === card.roleVal ? '' : card.roleVal); setCurrentPage(1); }}
                            className={`bg-white dark:bg-slate-800 p-5 rounded-2xl border transition-all text-left shadow-sm hover:shadow-md ${roleFilter === card.roleVal ? `border-${card.color}-400 ring-2 ring-${card.color}-100 dark:ring-${card.color}-900/30` : 'border-slate-200 dark:border-slate-700'}`}
                        >
                            <div className={`w-9 h-9 bg-${card.color}-50 dark:bg-${card.color}-900/20 rounded-xl flex items-center justify-center text-${card.color}-500 mb-3`}>
                                <card.icon size={18} />
                            </div>
                            <p className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1">{card.label}</p>
                            <p className="text-2xl font-black text-slate-800 dark:text-slate-100">{card.value}</p>
                        </button>
                    ))}
                </div>

                {/* Search & Filter */}
                <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 p-5 shadow-sm">
                    <div className="flex flex-col lg:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} style={{ color: searchInput ? brandColor : undefined }} />
                            <input
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-11 pr-4 py-3 text-sm font-medium outline-none transition-all text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                                style={{ borderColor: searchInput ? brandColor : undefined, boxShadow: searchInput ? `0 0 0 4px ${brandColor}10` : undefined }}
                                placeholder="Search by name or email and press Enter..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                onKeyDown={handleSearch}
                            />
                        </div>
                        <div className="lg:w-48">
                            <select
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none cursor-pointer transition-all"
                                value={roleFilter}
                                onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
                            >
                                <option value="">All Roles</option>
                                <option value="ADMIN">Admins</option>
                                <option value="PROCTOR">Proctors</option>
                                <option value="CANDIDATE">Candidates</option>
                            </select>
                        </div>
                        <div className="lg:w-48">
                            <select
                                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 outline-none cursor-pointer transition-all"
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                            >
                                <option value="">All Statuses</option>
                                <option value="active">Active Only</option>
                                <option value="inactive">Inactive Only</option>
                            </select>
                        </div>
                    </div>
                    {hasFilters && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                            <button onClick={clearFilters} className="text-xs font-black text-rose-500 hover:text-rose-600 uppercase tracking-widest">
                                ✕ Clear Filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Users Table */}
                <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">User</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Role</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date Joined</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center">
                                            <Loader2 className="animate-spin text-slate-300 mx-auto mb-3" size={32} />
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading users...</p>
                                        </td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-20 text-center">
                                            <Users size={36} className="mx-auto text-slate-200 mb-3" />
                                            <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No users match your search.</p>
                                        </td>
                                    </tr>
                                ) : users.map((user, i) => {
                                    const badge = getRoleBadge(user.role);
                                    const Icon = badge.icon;
                                    return (
                                        <motion.tr
                                            key={user._id}
                                            initial={{ opacity: 0, y: 4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.02 }}
                                            className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div
                                                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-white shrink-0"
                                                        style={{ backgroundColor: brandColor }}
                                                    >
                                                        {user.firstName?.[0]}{user.lastName?.[0]}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                                            {user.firstName} {user.lastName}
                                                        </p>
                                                        <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1 mt-0.5">
                                                            <Mail size={10} /> {user.email}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-center">
                                                    <span className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-tight flex items-center gap-1.5 ${badge.color}`}>
                                                        <Icon size={11} /> {badge.label}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${user.isActive !== false
                                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
                                                    : 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800'}`}
                                                >
                                                    {user.isActive !== false ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                                    {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </p>
                                                <p className="text-[10px] font-medium text-slate-400 mt-0.5 uppercase tracking-tighter">
                                                    {new Date(user.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => openEditModal(user)}
                                                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all active:scale-90"
                                                    title="Edit User"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex items-center justify-center gap-3 bg-slate-50/50 dark:bg-slate-800">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1 || loading}
                                className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm"
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <span className="text-xs font-black uppercase tracking-widest text-slate-500 min-w-[130px] text-center">
                                Page {currentPage} of {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(p => p + 1)}
                                disabled={currentPage >= totalPages || loading}
                                className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 disabled:opacity-40 transition-all shadow-sm"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            <AnimatePresence>
                {showModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                        onClick={closeModal}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92, y: 24 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.92, y: 24 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                            className="bg-white dark:bg-slate-800 rounded-[2rem] shadow-2xl w-full max-w-md p-8 relative"
                            onClick={e => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between mb-7">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100">
                                        {modalMode === 'CREATE' ? 'Create User' : 'Edit User Data'}
                                    </h2>
                                    <p className="text-slate-400 dark:text-slate-500 text-sm font-medium mt-0.5">
                                        {modalMode === 'CREATE' ? 'Add a new user to the system' : 'Update the user profile information'}
                                    </p>
                                </div>
                                <button
                                    onClick={closeModal}
                                    disabled={submitting}
                                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Alerts */}
                            <AnimatePresence mode="wait">
                                {formError && (
                                    <motion.div
                                        key="error"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden mb-5"
                                    >
                                        <div className="flex items-start gap-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 text-red-700 dark:text-red-300 rounded-2xl px-4 py-3 text-sm font-medium">
                                            <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                            {formError}
                                        </div>
                                    </motion.div>
                                )}
                                {formSuccess && (
                                    <motion.div
                                        key="success"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden mb-5"
                                    >
                                        <div className="flex items-center gap-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-2xl px-4 py-3 text-sm font-bold">
                                            <CheckCircle2 size={16} className="shrink-0" />
                                            {formSuccess}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Form */}
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">First Name</label>
                                        <input
                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all disabled:opacity-50"
                                            placeholder="John"
                                            value={form.firstName}
                                            onChange={e => { setForm(f => ({ ...f, firstName: e.target.value })); setFormError(''); }}
                                            required
                                            disabled={submitting}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Last Name</label>
                                        <input
                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all disabled:opacity-50"
                                            placeholder="Doe"
                                            value={form.lastName}
                                            onChange={e => { setForm(f => ({ ...f, lastName: e.target.value })); setFormError(''); }}
                                            required
                                            disabled={submitting}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center justify-between">
                                        Email Address
                                        {modalMode === 'EDIT' && (
                                            <span className="text-[9px] lowercase opacity-50 font-medium">Non-editable</span>
                                        )}
                                    </label>
                                    <div className="relative">
                                        <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="email"
                                            className={`w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-10 pr-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none transition-all ${modalMode === 'EDIT' ? 'cursor-not-allowed bg-slate-100 dark:bg-slate-800/50 grayscale-[0.5]' : 'focus:border-blue-400 focus:ring-2 focus:ring-blue-100'}`}
                                            placeholder="john@example.com"
                                            value={form.email}
                                            onChange={e => { setForm(f => ({ ...f, email: e.target.value })); setFormError(''); }}
                                            required
                                            readOnly={modalMode === 'EDIT'}
                                            disabled={submitting || modalMode === 'EDIT'}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Date of Birth</label>
                                    <div className="relative">
                                        <Calendar size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                        <input
                                            type="date"
                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl pl-10 pr-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all cursor-pointer disabled:opacity-50"
                                            value={form.dob}
                                            onChange={e => { setForm(f => ({ ...f, dob: e.target.value })); setFormError(''); }}
                                            required
                                            disabled={submitting}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                </div>

                                {/* Auto-generated password preview (Only on CREATE) */}
                                {modalMode === 'CREATE' && previewPassword && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="overflow-hidden"
                                    >
                                        <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                                <Lock size={13} />
                                                <span className="text-xs font-bold uppercase tracking-widest">Auto Password</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-sm font-bold text-slate-700 dark:text-slate-200">
                                                    {showGenPassword ? previewPassword : '•'.repeat(previewPassword.length)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowGenPassword(v => !v)}
                                                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                                >
                                                    {showGenPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                <div>
                                    <label className="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Role</label>
                                    <select
                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all cursor-pointer disabled:opacity-50"
                                        value={form.role}
                                        onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                                        disabled={submitting}
                                    >
                                        <option value="CANDIDATE">Candidate</option>
                                        <option value="PROCTOR">Proctor</option>
                                        <option value="ADMIN">Admin</option>
                                    </select>
                                </div>

                                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-2xl border border-slate-200 dark:border-slate-600 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${form.isActive ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                                            {form.isActive ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-slate-800 dark:text-slate-100">Account Status</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                {form.isActive ? 'User can log in' : 'Login is disabled'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
                                        className={`w-12 h-6 rounded-full relative transition-all duration-300 ${form.isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                    >
                                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${form.isActive ? 'left-7' : 'left-1'}`} />
                                    </button>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        disabled={submitting}
                                        className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="flex-1 py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-70 active:scale-95"
                                        style={{ backgroundColor: brandColor, boxShadow: `0 4px 14px -2px ${brandColor}66` }}
                                    >
                                        {submitting ? (
                                            <><Loader2 size={16} className="animate-spin" /> {modalMode === 'CREATE' ? 'Creating...' : 'Updating...'}</>
                                        ) : (
                                            <>
                                                {modalMode === 'CREATE' ? <Plus size={16} /> : <Save size={16} />}
                                                {modalMode === 'CREATE' ? 'Create User' : 'Save Changes'}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SuperUserUsersPage;
