import React, { useState, useEffect } from 'react';
import { Shield, Activity, Users, FileText, Database, BookOpen, UserCheck, AlertTriangle, Calendar, ChevronRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useBranding } from '../../../context/BrandingContext';
import api from '../../../services/api';

const SuperUserDashboardPage = () => {
    const navigate = useNavigate();
    const { brandColor } = useBranding();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/api/superuser/dashboard-stats');
                setStats(res.data);
            } catch (err) {
                console.error('Failed to fetch dashboard stats:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const StatCard = ({ title, value, subValue, icon: Icon, color }) => (
        <motion.div
            whileHover={{ y: -5 }}
            className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden group"
        >
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${color}-50 dark:bg-${color}-900/10 rounded-bl-[80px] -mr-6 -mt-6 transition-transform group-hover:scale-110`} />
            <div className="relative z-10">
                <div className={`w-12 h-12 bg-${color}-50 dark:bg-${color}-900/20 rounded-2xl flex items-center justify-center mb-4 text-${color}-600 dark:text-${color}-400`}>
                    <Icon size={24} />
                </div>
                <h3 className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-widest mb-1">{title}</h3>
                <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-800 dark:text-slate-100">{value}</span>
                    {subValue && <span className="text-xs font-bold text-slate-400">{subValue}</span>}
                </div>
            </div>
        </motion.div>
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="animate-spin text-slate-300" size={48} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-transparent p-4 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-10">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-4xl font-black text-slate-800 dark:text-slate-100 tracking-tight mb-2">Command Center</h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Real-time system oversight and global analytics.</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="bg-white dark:bg-slate-800 px-5 py-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">System Operational</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Primary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard
                        title="Global Users"
                        value={stats?.users?.total || 0}
                        subValue={`${stats?.users?.candidate || 0} Candidates`}
                        icon={Users}
                        color="indigo"
                    />
                    <StatCard
                        title="Examinations"
                        value={stats?.exams?.total || 0}
                        subValue={`${stats?.exams?.registrations || 0} Enrollments`}
                        icon={BookOpen}
                        color="blue"
                    />
                    <StatCard
                        title="Courses"
                        value={stats?.courses?.total || 0}
                        icon={Database}
                        color="emerald"
                    />
                    <StatCard
                        title="Security Alerts"
                        value={stats?.security?.alerts || 0}
                        icon={AlertTriangle}
                        color="rose"
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* User Breakdown */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 p-8 shadow-sm">
                            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                                <Users size={20} className="text-indigo-500" />
                                User Breakdown
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { label: 'Admins', count: stats?.users?.admin, color: 'indigo', icon: Shield },
                                    { label: 'Proctors', count: stats?.users?.proctor, color: 'emerald', icon: UserCheck },
                                    { label: 'Candidates', count: stats?.users?.candidate, color: 'blue', icon: Users },
                                ].map((item) => (
                                    <div key={item.label} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-2xl transition-all hover:scale-[1.02]">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg bg-${item.color}-100 dark:bg-${item.color}-900/20 flex items-center justify-center text-${item.color}-600 dark:text-${item.color}-400`}>
                                                <item.icon size={16} />
                                            </div>
                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{item.label}</span>
                                        </div>
                                        <span className="text-sm font-black text-slate-800 dark:text-slate-100">{item.count || 0}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[2rem] p-8 text-white shadow-xl shadow-indigo-200/50 dark:shadow-none overflow-hidden relative">
                            <div className="relative z-10">
                                <Shield size={32} className="mb-4 opacity-80" />
                                <h3 className="text-xl font-black mb-2 tracking-tight">System Security</h3>
                                <p className="text-indigo-100 text-sm font-medium leading-relaxed opacity-90">
                                    All subsystems are currently monitored. Encryption is active for all user sessions.
                                </p>
                            </div>
                            <Activity size={120} className="absolute -bottom-8 -right-8 text-white opacity-10 rotate-12" />
                        </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200/60 dark:border-slate-700 overflow-hidden shadow-sm h-full">
                            <div className="p-8 border-b border-slate-50 dark:border-slate-700 flex items-center justify-between">
                                <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                    <FileText size={20} className="text-amber-500" />
                                    Recent System Activity
                                </h3>
                                <button
                                    onClick={() => navigate('/superuser/audit-logs')}
                                    className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest hover:underline flex items-center gap-1"
                                >
                                    View Detailed Logs <ChevronRight size={14} />
                                </button>
                            </div>
                            <div className="divide-y divide-slate-50 dark:divide-slate-700">
                                {stats?.recentActivity?.length > 0 ? (
                                    stats.recentActivity.map((log) => (
                                        <div key={log._id} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-all flex items-start justify-between gap-4">
                                            <div className="flex gap-4 min-w-0">
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                                    <span className="text-xs font-black text-slate-500 italic uppercase">
                                                        {log.action?.charAt(0)}
                                                    </span>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                                        {log.performedBy?.firstName} {log.performedBy?.lastName}
                                                        <span className="text-slate-400 font-medium ml-2">performed {log.action} on {log.targetType}</span>
                                                    </p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 flex items-center gap-1">
                                                        <Calendar size={10} /> {new Date(log.createdAt).toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-tighter shrink-0 border 
                                                ${log.action === 'CREATE' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                    log.action === 'DELETE' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                                        'bg-slate-50 text-slate-600 border-slate-100'}`}
                                            >
                                                {log.action}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-12 text-center">
                                        <Activity size={32} className="mx-auto text-slate-200 mb-4" />
                                        <p className="text-slate-400 font-bold tracking-widest text-xs uppercase">No recent activity detected</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperUserDashboardPage;

