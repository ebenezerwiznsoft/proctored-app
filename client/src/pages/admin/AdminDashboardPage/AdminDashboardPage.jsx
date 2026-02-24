import React, { useState, useEffect } from 'react';
import {
    Activity, Users, FileCheck, AlertTriangle,
    TrendingUp, Clock, Shield, Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import api from '../../../services/api';
import { useBranding } from '../../../context/BrandingContext';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const AdminDashboardPage = () => {
    const { brandColor } = useBranding();
    const [stats, setStats] = useState({
        totalExams: 0,
        activeExams: 0,
        totalCandidates: 0,
        totalProctors: 0,
        alertsToday: 0
    });
    const [weeklyStats, setWeeklyStats] = useState([]);
    const [recentActivity, setRecentActivity] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/api/admin/dashboard-stats');
                if (res.data && res.data.stats) {
                    setStats(res.data.stats);
                    setRecentActivity(res.data.recentActivity || []);
                    setWeeklyStats(res.data.weeklyStats || []);
                }
            } catch (error) {
                console.error("Failed to fetch dashboard stats:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const chartData = {
        labels: weeklyStats.map(s => s.day),
        datasets: [
            {
                label: 'Exams',
                data: weeklyStats.map(s => s.count),
                backgroundColor: brandColor,
                borderRadius: 6,
                hoverBackgroundColor: `${brandColor}dd`,
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#1e293b',
                padding: 12,
                titleFont: { size: 13 },
                bodyFont: { size: 14, weight: 'bold' },
                cornerRadius: 8,
                displayColors: false,
                callbacks: {
                    label: (context) => `${context.parsed.y} Exams`
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: '#f1f5f9', borderDash: [5, 5] },
                ticks: { stepSize: 1, font: { size: 11, weight: 'bold', family: 'Inter' }, color: '#94a3b8' },
                border: { display: false }
            },
            x: {
                grid: { display: false },
                ticks: { font: { size: 11, weight: 'bold', family: 'Inter' }, color: '#94a3b8' },
                border: { display: false }
            }
        }
    };

    const StatCard = ({ title, value, icon: Icon, color, subtext }) => (
        <motion.div
            whileHover={{ y: -5 }}
            className={`bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none relative overflow-hidden group`}
        >
            <div className={`absolute top-0 right-0 w-32 h-32 bg-${color}-50 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-110`} />

            <div className="relative z-10">
                <div className={`w-12 h-12 bg-${color}-100 rounded-2xl flex items-center justify-center mb-4 text-${color}-600`}>
                    <Icon size={24} />
                </div>
                <h3 className="text-slate-500 dark:text-slate-400 font-bold text-xs uppercase tracking-wider mb-1">{title}</h3>
                <div className="flex items-end gap-2">
                    <span className="text-3xl font-black text-slate-800 dark:text-slate-100">{value}</span>
                    {subtext && <span className="text-xs font-bold text-emerald-500 mb-1.5">{subtext}</span>}
                </div>
            </div>
        </motion.div>
    );

    const ActivityItem = ({ action, performedBy, targetType, createdAt, details }) => {
        const date = new Date(createdAt);
        const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let Icon = Activity;
        let color = 'slate';

        if (action === 'CREATE') { Icon = FileCheck; color = 'emerald'; }
        if (action === 'DELETE') { Icon = AlertTriangle; color = 'rose'; }
        if (action === 'UPDATE') { Icon = TrendingUp; color = 'blue'; }
        if (action === 'LOGIN') { Icon = Users; color = 'indigo'; }

        return (
            <div className="flex gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-2xl transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-700">
                <div className={`w-10 h-10 rounded-xl bg-${color}-50 flex items-center justify-center text-${color}-500 shrink-0`}>
                    <Icon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {performedBy ? `${performedBy.firstName} ${performedBy.lastName}` : 'System'}
                        <span className="text-slate-400 dark:text-slate-500 font-medium"> {action.toLowerCase()}d </span>
                        <span className="text-slate-800 dark:text-slate-200">{targetType}</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {details ? JSON.stringify(details).slice(0, 60) + (JSON.stringify(details).length > 60 ? '...' : '') : 'No details'}
                    </p>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-400">{time}</p>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-8 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-transparent p-8 lg:p-12 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-12">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <h1 className="text-4xl font-black text-slate-800 dark:text-slate-100 mb-2">Dashboard</h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium">Welcome back, Admin. Here's what's happening today.</p>
                    </div>
                    <div className="flex items-center gap-3 bg-white dark:bg-slate-800 px-4 py-2 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <Calendar size={18} className="text-indigo-500" />
                        <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard
                        title="Total Exams"
                        value={stats.totalExams}
                        icon={FileCheck}
                        color="indigo"
                        subtext="+2 this week"
                    />
                    <StatCard
                        title="Live Sessions"
                        value={stats.activeExams}
                        icon={Activity}
                        color="emerald"
                        subtext="Active now"
                    />
                    <StatCard
                        title="Registered Candidates"
                        value={stats.totalCandidates}
                        icon={Users}
                        color="blue"
                    />
                    <StatCard
                        title="Security Alerts"
                        value={stats.alertsToday}
                        icon={Shield}
                        color="rose"
                        subtext="Today"
                    />
                </div>

                {/* Content Split */}
                <div className="grid lg:grid-cols-3 gap-8">

                    {/* Main Chart Area (Placeholder for now) */}
                    <div className="lg:col-span-2 space-y-8">
                        <section className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-700">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">Exam Schedule (Last 7 Days)</h2>
                            </div>
                            <div className="h-80 w-full mt-4">
                                <Bar data={chartData} options={chartOptions} />
                            </div>
                        </section>
                    </div>

                    {/* Recent Activity Sidebar */}
                    <div className="lg:col-span-1">
                        <section className="bg-white dark:bg-slate-800 p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-700 h-full">
                            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-6 px-2">Recent Activity</h2>
                            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                                {recentActivity.length > 0 ? (
                                    recentActivity.map((log) => (
                                        <ActivityItem key={log._id} {...log} />
                                    ))
                                ) : (
                                    <div className="text-center py-12 text-slate-400">
                                        <Clock size={32} className="mx-auto mb-3 opacity-50" />
                                        <p className="text-xs font-bold uppercase tracking-widest">No recent activity</p>
                                    </div>
                                )}
                            </div>

                        </section>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AdminDashboardPage;