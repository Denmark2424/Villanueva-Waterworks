import { useState, useEffect, useMemo } from 'react';
import GuestLayout from '../../components/feature/GuestLayout';
import { supabase } from '../../lib/supabase';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

interface MonthlyData {
    month: string;
    count: number;
}

const PublicChartPage = () => {
    const [allReports, setAllReports] = useState<any[]>([]);
    const [filteredReportsData, setFilteredReportsData] = useState<any[]>([]);
    const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
    const [loading, setLoading] = useState(true);
    const [chartType, setChartType] = useState<'line' | 'bar'>('bar');
    const [filterCategory, setFilterCategory] = useState('total');
    const [filterBarangay, setFilterBarangay] = useState('all');
    const [filterIncidentType, setFilterIncidentType] = useState('all');

    const BARANGAYS = [
        "Balacanas", "Dayawan", "Imelda", "Katipunan", "Kimaya",
        "Looc", "Poblacion 1", "Poblacion 2", "Poblacion 3", "San Martin", "Tambobong"
    ];

    const INCIDENT_TYPES = [
        "Low Pressure", "Leaking", "Stolen Meter", "No Water Supply"
    ];

    useEffect(() => {
        loadAllData();

        const reportsSubscription = supabase
            .channel('public-reports-chart-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
                loadAllData();
            })
            .subscribe();

        return () => {
            reportsSubscription.unsubscribe();
        };
    }, []);

    // Filter logic whenever reports or filter states change
    useEffect(() => {
        applyFilters();
    }, [allReports, filterCategory, filterBarangay, filterIncidentType]);

    const loadAllData = async () => {
        try {
            const twelveMonthsAgo = new Date();
            twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
            twelveMonthsAgo.setDate(1);
            twelveMonthsAgo.setHours(0, 0, 0, 0);

            const { data: reports, error } = await supabase
                .from('reports')
                .select('created_at, status, barangay, incident_type')
                .gte('created_at', twelveMonthsAgo.toISOString());

            if (error) throw error;
            setAllReports(reports || []);
        } catch (error) {
            console.error('Error loading chart data:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...allReports];

        // 1. Category Filter
        if (filterCategory === 'approved') {
            filtered = filtered.filter(r => r.status === 'pending' || r.status === 'in_progress' || r.status === 'paused');
        } else if (filterCategory === 'resolved') {
            filtered = filtered.filter(r => r.status === 'resolved' || r.status === 'archived');
        } else {
            // "total" - exclude pending_review if necessary, but usually public charts show all approved ones
            // Based on earlier context, approved status includes pending, in_progress, resolved, archived
            filtered = filtered.filter(r => ['pending', 'in_progress', 'paused', 'resolved', 'archived'].includes(r.status));
        }

        // 2. Barangay Filter
        if (filterBarangay !== 'all') {
            filtered = filtered.filter(r => r.barangay === filterBarangay);
        }

        // 3. Incident Type Filter
        if (filterIncidentType !== 'all') {
            filtered = filtered.filter(r => r.incident_type === filterIncidentType);
        }

        setFilteredReportsData(filtered);
        processChartData(filtered);
    };

    const processChartData = (reports: any[]) => {
        const monthCounts: { [key: string]: number } = {};
        const currentDate = new Date();

        for (let i = 11; i >= 0; i--) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            monthCounts[monthKey] = 0;
        }

        reports.forEach((report) => {
            const date = new Date(report.created_at);
            const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
            if (monthCounts.hasOwnProperty(monthKey)) {
                monthCounts[monthKey]++;
            }
        });

        const chartData = Object.entries(monthCounts).map(([month, count]) => ({
            month,
            count,
        }));

        setMonthlyData(chartData);
    };

    const chartData = useMemo(() => ({
        labels: monthlyData.map((d) => d.month),
        datasets: [
            {
                label: filterCategory === 'total' ? 'Total Reports' : filterCategory === 'approved' ? 'Approved Reports' : 'Resolved Reports',
                data: monthlyData.map((d) => d.count),
                backgroundColor: chartType === 'bar'
                    ? 'rgba(20, 184, 166, 0.8)'
                    : 'rgba(20, 184, 166, 0.2)',
                borderColor: 'rgba(20, 184, 166, 1)',
                borderWidth: 2,
                fill: chartType === 'line',
                tension: 0.4,
                pointBackgroundColor: 'rgba(20, 184, 166, 1)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
            },
        ],
    }), [monthlyData, chartType, filterCategory]);

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top' as const,
                labels: {
                    font: { size: 14, weight: 'bold' as const },
                    color: '#374151',
                    padding: 20,
                },
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 12,
                titleFont: { size: 14, weight: 'bold' as const },
                bodyFont: { size: 13 },
                cornerRadius: 8,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    stepSize: 1,
                    font: { size: 12 },
                    color: '#6B7280',
                },
                grid: { color: 'rgba(0, 0, 0, 0.05)' },
                title: {
                    display: true,
                    text: 'Number of Reports',
                    font: { size: 14, weight: 'bold' as const },
                    color: '#374151',
                },
            },
            x: {
                ticks: {
                    font: { size: 12 },
                    color: '#6B7280',
                },
                grid: { display: false },
                title: {
                    display: true,
                    text: 'Month',
                    font: { size: 14, weight: 'bold' as const },
                    color: '#374151',
                },
            },
        },
    }), []);

    return (
        <GuestLayout>
            <div className="bg-gray-50 flex-1 min-h-screen pb-20">
                {/* Header Section */}
                <section className="relative pt-32 pb-20 bg-gradient-to-br from-ocean to-aqua">
                    <div className="w-full max-w-[98%] mx-auto px-6 text-center">
                        <div className="flex items-center justify-center gap-2 mb-4">
                            <i className="ri-bar-chart-fill text-white text-3xl"></i>
                            <span className="text-white/90 font-semibold text-sm uppercase tracking-wider">Report Analytics</span>
                        </div>
                        <h1 className="font-serif font-bold text-white text-5xl md:text-6xl mb-4">
                            Public Report Chart
                        </h1>
                        <p className="text-white/90 text-lg max-w-2xl mx-auto">
                            Visual overview of community report submissions over the last 12 months
                        </p>
                    </div>
                </section>

                {/* Filters Section */}
                <section className="py-8 relative z-10">
                    <div className="w-full max-w-[98%] mx-auto px-6">
                        <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100 flex flex-col lg:flex-row gap-6">
                            <div className="flex-1 space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-folder-open-line"></i> Category
                                </label>
                                <select
                                    value={filterCategory}
                                    onChange={(e) => setFilterCategory(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="total">All Reports (Total)</option>
                                    <option value="approved">Approved Reports (Active)</option>
                                    <option value="resolved">Resolved Reports (Closed)</option>
                                </select>
                            </div>

                            <div className="flex-1 space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-map-pin-line"></i> Barangay
                                </label>
                                <select
                                    value={filterBarangay}
                                    onChange={(e) => setFilterBarangay(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="all">All Barangays</option>
                                    {BARANGAYS.map(b => (
                                        <option key={b} value={b}>{b}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex-1 space-y-2">
                                <label className="text-xs font-bold text-ocean uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-error-warning-line"></i> Incident Type
                                </label>
                                <select
                                    value={filterIncidentType}
                                    onChange={(e) => setFilterIncidentType(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-aqua text-sm font-medium cursor-pointer"
                                >
                                    <option value="all">All Incident Types</option>
                                    {INCIDENT_TYPES.map(t => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Main Content */}
                <section>
                    <div className="w-full max-w-[98%] mx-auto px-6">
                        {loading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="text-center">
                                    <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-white rounded-2xl shadow-lg border border-gray-100">
                                        <i className="ri-loader-4-line text-3xl text-aqua animate-spin"></i>
                                    </div>
                                    <p className="text-sm font-medium text-gray-600">Loading analytics...</p>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Stats Row */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                                    <div className="bg-white rounded-2xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="w-12 h-12 flex items-center justify-center bg-blue-50 rounded-xl">
                                                <i className="ri-file-list-3-line text-blue-600 text-xl"></i>
                                            </div>
                                            <span className="text-4xl font-bold text-ocean">{filteredReportsData.length}</span>
                                        </div>
                                        <h3 className="text-sm font-bold text-ocean uppercase tracking-wider">Reports Match</h3>
                                        <p className="text-xs text-gray-500 mt-1">Based on current filters</p>
                                    </div>

                                    <div className="bg-white rounded-2xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="w-12 h-12 flex items-center justify-center bg-green-50 rounded-xl">
                                                <i className="ri-calendar-event-line text-green-600 text-xl"></i>
                                            </div>
                                            <span className="text-4xl font-bold text-ocean">12</span>
                                        </div>
                                        <h3 className="text-sm font-bold text-ocean uppercase tracking-wider">Months Tracked</h3>
                                        <p className="text-xs text-gray-500 mt-1">Historical data period</p>
                                    </div>

                                    <div className="bg-white rounded-2xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-all duration-300">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="w-12 h-12 flex items-center justify-center bg-orange-50 rounded-xl">
                                                <i className="ri-line-chart-line text-orange-600 text-xl"></i>
                                            </div>
                                            <span className="text-4xl font-bold text-ocean">
                                                {(filteredReportsData.length / 12).toFixed(1)}
                                            </span>
                                        </div>
                                        <h3 className="text-sm font-bold text-ocean uppercase tracking-wider">Monthly Avg</h3>
                                        <p className="text-xs text-gray-500 mt-1">Average filtered results</p>
                                    </div>
                                </div>

                                {/* Chart Card */}
                                <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
                                    <div className="p-8 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div>
                                            <h2 className="text-2xl font-bold text-ocean">Submission Trends</h2>
                                            <p className="text-sm text-gray-500 mt-1">
                                                Showing {filterCategory === 'total' ? 'all' : filterCategory} reports
                                                in {filterBarangay === 'all' ? 'all barangays' : filterBarangay}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-gray-100">
                                            <button
                                                onClick={() => setChartType('bar')}
                                                className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 cursor-pointer ${chartType === 'bar'
                                                    ? 'bg-aqua text-white shadow-lg shadow-aqua/20'
                                                    : 'text-gray-500 hover:text-ocean'
                                                    }`}
                                            >
                                                <i className="ri-bar-chart-line font-normal"></i>
                                                Bar View
                                            </button>
                                            <button
                                                onClick={() => setChartType('line')}
                                                className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 cursor-pointer ${chartType === 'line'
                                                    ? 'bg-aqua text-white shadow-lg shadow-aqua/20'
                                                    : 'text-gray-500 hover:text-ocean'
                                                    }`}
                                            >
                                                <i className="ri-line-chart-line font-normal"></i>
                                                Line View
                                            </button>
                                        </div>
                                    </div>
                                    <div className="p-8 h-[500px]">
                                        {monthlyData.length === 0 || filteredReportsData.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center h-full">
                                                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                                    <i className="ri-bar-chart-box-line text-4xl text-gray-300"></i>
                                                </div>
                                                <p className="text-lg font-bold text-ocean">No data to display</p>
                                                <p className="text-sm text-gray-500">Try adjusting your filters</p>
                                            </div>
                                        ) : chartType === 'bar' ? (
                                            <Bar data={chartData} options={chartOptions} />
                                        ) : (
                                            <Line data={chartData} options={chartOptions} />
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </section>
            </div>
        </GuestLayout>
    );
};

export default PublicChartPage;
