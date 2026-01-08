import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/feature/AdminLayout';
import { supabase } from '../../../lib/supabase';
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

const AdminReportChartPage = () => {
    const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
    const [loading, setLoading] = useState(true);
    const [chartType, setChartType] = useState<'line' | 'bar'>('bar');
    const [totalReports, setTotalReports] = useState(0);

    useEffect(() => {
        loadChartData();

        // Subscribe to real-time updates
        const reportsSubscription = supabase
            .channel('reports-chart-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
                loadChartData();
            })
            .subscribe();

        return () => {
            reportsSubscription.unsubscribe();
        };
    }, []);

    const loadChartData = async () => {
        try {
            // Get reports from the last 12 months
            const twelveMonthsAgo = new Date();
            twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
            twelveMonthsAgo.setDate(1); // Start of the month
            twelveMonthsAgo.setHours(0, 0, 0, 0);

            const { data: reports, error } = await supabase
                .from('reports')
                .select('created_at')
                .gte('created_at', twelveMonthsAgo.toISOString());

            if (error) throw error;

            // Get total count
            setTotalReports(reports?.length || 0);

            // Process data by month
            const monthCounts: { [key: string]: number } = {};
            const currentDate = new Date();

            // Initialize last 12 months
            for (let i = 11; i >= 0; i--) {
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
                const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
                monthCounts[monthKey] = 0;
            }

            // Count reports by month
            reports?.forEach((report) => {
                const date = new Date(report.created_at);
                const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
                if (monthCounts.hasOwnProperty(monthKey)) {
                    monthCounts[monthKey]++;
                }
            });

            // Convert to array format
            const chartData = Object.entries(monthCounts).map(([month, count]) => ({
                month,
                count,
            }));

            setMonthlyData(chartData);
        } catch (error) {
            console.error('Error loading chart data:', error);
        } finally {
            setLoading(false);
        }
    };

    const chartData = useMemo(() => ({
        labels: monthlyData.map((d) => d.month),
        datasets: [
            {
                label: 'Total Reports',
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
    }), [monthlyData, chartType]);

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top' as const,
                labels: {
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                    padding: 20,
                },
            },
            title: {
                display: false,
            },
            tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 12,
                titleFont: {
                    size: 14,
                    weight: 'bold' as const,
                },
                bodyFont: {
                    size: 13,
                },
                cornerRadius: 8,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    stepSize: 1,
                    font: {
                        size: 12,
                    },
                    color: '#6B7280',
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)',
                },
                title: {
                    display: true,
                    text: 'Number of Reports',
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                },
            },
            x: {
                ticks: {
                    font: {
                        size: 12,
                    },
                    color: '#6B7280',
                },
                grid: {
                    display: false,
                },
                title: {
                    display: true,
                    text: 'Month',
                    font: {
                        size: 14,
                        weight: 'bold' as const,
                    },
                    color: '#374151',
                },
            },
        },
    }), []); // Options are static in this case

    if (loading) {
        return (
            <AdminLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-white rounded-2xl shadow-lg border border-gray-100">
                            <i className="ri-loader-4-line text-3xl text-aqua animate-spin"></i>
                        </div>
                        <p className="text-sm font-medium text-gray-600">Loading chart data...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="overflow-auto">
                <div className="p-6 lg:p-8 w-full max-w-[98%] mx-auto">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="font-serif font-bold text-ocean text-4xl mb-2">Report Chart</h1>
                        <p className="text-gray-600 font-medium">Visual representation of all reports over time</p>
                    </div>

                    {/* Stats Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-blue-50 rounded-2xl">
                                    <i className="ri-file-list-3-line text-blue-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">{totalReports}</span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Total Reports</h3>
                            <p className="text-xs text-gray-500">All submitted reports</p>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-green-50 rounded-2xl">
                                    <i className="ri-calendar-line text-green-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">12</span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Months Tracked</h3>
                            <p className="text-xs text-gray-500">Last 12 months of data</p>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-50 hover:shadow-lg transition-all duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-14 h-14 flex items-center justify-center bg-orange-50 rounded-2xl">
                                    <i className="ri-line-chart-line text-orange-600 text-2xl"></i>
                                </div>
                                <span className="text-3xl font-bold text-ocean">
                                    {monthlyData.length > 0 ? (totalReports / 12).toFixed(1) : 0}
                                </span>
                            </div>
                            <h3 className="text-sm font-bold text-ocean mb-1">Monthly Average</h3>
                            <p className="text-xs text-gray-500">Average reports per month</p>
                        </div>
                    </div>

                    {/* Chart Card */}
                    <div className="bg-white rounded-2xl shadow-md border border-gray-50 p-6 mb-8">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-ocean">Monthly Report Submissions</h2>
                                <p className="text-sm text-gray-500 mt-1">All reports tracked over the last 12 months</p>
                            </div>
                            <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                                <button
                                    onClick={() => setChartType('bar')}
                                    className={`px-5 py-2 rounded-lg text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer flex items-center gap-2 ${chartType === 'bar'
                                        ? 'bg-aqua text-white shadow-md shadow-aqua/20'
                                        : 'text-gray-500 hover:text-ocean'
                                        }`}
                                >
                                    <i className="ri-bar-chart-line"></i>
                                    Bar Chart
                                </button>
                                <button
                                    onClick={() => setChartType('line')}
                                    className={`px-5 py-2 rounded-lg text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer flex items-center gap-2 ${chartType === 'line'
                                        ? 'bg-aqua text-white shadow-md shadow-aqua/20'
                                        : 'text-gray-500 hover:text-ocean'
                                        }`}
                                >
                                    <i className="ri-line-chart-line"></i>
                                    Line Chart
                                </button>
                            </div>
                        </div>

                        <div className="h-[400px]">
                            {monthlyData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full">
                                    <div className="w-20 h-20 flex items-center justify-center bg-gray-50 rounded-full mb-4">
                                        <i className="ri-bar-chart-line text-4xl text-gray-300"></i>
                                    </div>
                                    <p className="text-lg font-bold text-ocean mb-1">No data available</p>
                                    <p className="text-sm text-gray-500">Reports will appear here once they are submitted</p>
                                </div>
                            ) : chartType === 'bar' ? (
                                <Bar data={chartData} options={chartOptions} />
                            ) : (
                                <Line data={chartData} options={chartOptions} />
                            )}
                        </div>
                    </div>

                    {/* Monthly Breakdown Table */}
                    <div className="bg-white rounded-2xl shadow-md border border-gray-50 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold text-ocean">Monthly Breakdown</h2>
                                <p className="text-sm text-gray-500 mt-1">Detailed report counts by month</p>
                            </div>
                            <div className="w-12 h-12 flex items-center justify-center bg-aqua/10 rounded-xl">
                                <i className="ri-table-line text-aqua text-2xl"></i>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50/50">
                                    <tr>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Month
                                        </th>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Number of Reports
                                        </th>
                                        <th className="px-8 py-4 text-left text-xs font-bold text-ocean uppercase tracking-wider">
                                            Percentage Distribution
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {monthlyData.map((data, index) => (
                                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <span className="text-sm font-bold text-ocean">{data.month}</span>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <span className="text-sm font-bold text-ocean">{data.count}</span>
                                            </td>
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex-1 bg-gray-100 rounded-full h-2.5 max-w-[240px]">
                                                        <div
                                                            className="bg-aqua h-2.5 rounded-full transition-all duration-700 shadow-sm shadow-aqua/20"
                                                            style={{
                                                                width: `${totalReports > 0 ? (data.count / totalReports) * 100 : 0}%`,
                                                            }}
                                                        ></div>
                                                    </div>
                                                    <span className="text-sm font-bold text-ocean min-w-[3rem]">
                                                        {totalReports > 0 ? ((data.count / totalReports) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default AdminReportChartPage;
